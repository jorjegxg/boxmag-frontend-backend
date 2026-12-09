# SOURCE OF TRUTH — Boxmag behavior

**Autoritate:** acest fișier definește comportamentul așteptat al produsului.
`AGENTS.md` = hartă de navigare / setup. Docs Cypress = selectori și pași UI.
La conflict: **codul + acest fișier** câștigă; update SoT + test în același PR.

**Piramidă de teste:** unit FE (Vitest) · unit/API BE (Vitest + Supertest) · e2e Cypress · smoke CI.
Fără visual regression, OpenAPI contract, Gherkin.

**Regulă:** fiecare invariantă are ID `INV-*`. Test nou fără ID aici = out of scope.
Schimbare de comportament = update SoT + test pe nivelul potrivit.

---

## 1. Invariante

### Cantitate & prețuri

| ID | Regulă | Cod |
|----|--------|-----|
| `INV-QTY-100` | Cantitate minimă pe linie e-commerce = **100**. UI clampează; API checkout/admin respinge sub 100. | `boxmag-backend/src/constants/order.ts`, `boxmag4/app/constants/order.ts` |
| `INV-TIERS` | Tier-uri afișate în shop: **300**, **500**, **Pallet**. Legacy `100` / `<100` / `under100` filtrate. | `boxmag-backend/src/constants/price-tiers.ts` |
| `INV-TAX-SERVER` | Taxa la checkout = `TAX_PERCENT` din env (default 21%). **Nu** se încredere în `vatPercent` de la client. | `payments.route.ts` |
| `INV-CHECKOUT-TIER-300` | Prețul de checkout e recalculat server-side din catalog, tier **`"300"`** (ex-tax) + shipping din DB. Client prices overwrite = ignorat. Produsele din tipuri de cutii inactive sunt respinse. | `services/checkout-pricing.ts`, `payments.route.ts` |

### Plăți Stripe

| ID | Regulă | Cod |
|----|--------|-----|
| `INV-WEBHOOK-PAID` | Doar webhook Stripe marchează comanda `paid`. `GET /api/payments/sessions/:id` e read-only (status + order id/number + email; fără PII contact). `checkout.session.completed` marchează `paid` doar dacă `session.payment_status = 'paid'`; `expired` / `async_payment_failed` nu retrogradează niciodată o comandă `paid`. | `payments.route.ts`, `app.ts` (raw body) |
| `INV-STRIPE-LOCK` | Admin **nu** poate schimba manual `payment_status` dacă există `stripe_session_id`. | `orders.route.ts` |
| `INV-PAY-STATUS` | Valori permise: `pending`, `paid`, `failed`. | `orders.route.ts` |
| `INV-CHECKOUT-TOTALS` | Sumele comenzii B2C se calculează în unități minore din exact ce taxează Stripe (preț unitar rotunjit × cantitate): `subtotal_cents + vat_cents + shipping_cents = total_amount_cents` = suma liniilor Stripe, în EUR și în RON. | `payments.route.ts` |
| `INV-PRICE-CHANGED` | Clientul trimite `expectedTotal` (totalul EUR afișat în coș). Dacă diferă de totalul recalculat de server cu peste 0,02 € → `409 { code: "PRICE_CHANGED" }` cu sumele și prețurile noi; **nu** se creează comandă / sesiune Stripe. UI actualizează coșul, afișează noul total și cere o a doua confirmare. | `payments.route.ts`, `checkout/page.tsx`, `cart_store.ts` |
| `INV-PENDING-REUSE` | Un nou click pe „Plătește” din același tab trimite `pendingOrderId` + `pendingSessionId`; dacă se potrivesc id + `stripe_session_id` + email și comanda e încă `pending`, vechea sesiune Stripe e expirată și comanda e **actualizată**, nu duplicată. Sesiune deja `complete` sau referință nepotrivită → comandă nouă. | `payments.route.ts`, `checkout/page.tsx` |

### Comenzi

| ID | Regulă | Cod |
|----|--------|-----|
| `INV-ORDER-STATUS` | Valori permise: `new`, `in progress`, `completed`. | `orders.route.ts` |
| `INV-ORDER-ARCHIVE` | Arhivarea comenzii = doar admin (`PATCH /api/orders/:id/archive`, body `{ archived: boolean }`), setează/golește `orders.archived_at`; **nu** atinge `status` / `payment_status`. `GET /api/orders` filtrează doar cu `archived=true|false` (opt-in); fără parametru nu filtrează, deci lista clientului din `/account` include și comenzile arhivate. Admin: tab „Active” / „Arhivate” (`/admin/orders?view=arhivate`) + buton Arhivează / Restaurează în listă și în detaliu. | `orders.route.ts`, `admin/orders/page.tsx`, `admin/orders/[id]/page.tsx` |
| `INV-GUEST-LINK` | La verify-email / login reușit, comenzile guest cu același email se leagă de user. B2C checkout **și** B2B `POST /api/orders` setează `user_id` doar dacă cookie sesiune + email match (nu pe existența email-ului în DB; `accountEmail` din body e ignorat). | `auth.route.ts`, `link-guest-orders.ts`, `payments.route.ts`, `orders.route.ts` |

### Auth

| ID | Regulă | Cod |
|----|--------|-----|
| `INV-AUTH-ADMIN` | Admin: cookie `boxmag-admin-session` **sau** `Authorization: Bearer` / `x-admin-token`. Fără config → 503 pe rute protejate. Token cookie `v3.{exp}.{HMAC-SHA256(parolă, salt:v3.exp)}`, TTL 7 zile, identic în Next și backend (vector de test comun). Logout = `DELETE /api/admin/auth` (expiră cookie-ul) + buton „Deconectare” în nav. | `require-admin.ts`, `config/admin-auth.ts`, `boxmag4/lib/admin-auth.ts`, `app/api/admin/auth/route.ts` |
| `INV-AUTH-USER` | Customer: cookie `boxmag-user-session` (HMAC, TTL 14 zile) + `localStorage` pe FE (`boxmag.auth.*`). | `require-user.ts`, `user-auth.ts` |
| `INV-SESSION-RESET` | Semnătura cookie-ului `boxmag-user-session` acoperă și un „credential stamp” = sha256(`users.password_hash`). La fiecare request autentificat se citește stamp-ul curent; după resetarea parolei (sau cont dezactivat/șters) toate sesiunile emise anterior → 401. Eroare DB la lookup = fail closed. | `user-auth.ts`, `services/user-credential-stamp.ts`, `require-user.ts` |
| `INV-ADMIN-PASSWORD` | În producție `ADMIN_PASSWORD` are minimum **12** caractere (backend-ul refuză să pornească altfel). Login admin: 10 încercări / 15 min per IP. | `config/env.ts`, `boxmag4/app/api/admin/auth/route.ts` |
| `INV-CLIENT-IP` | Limitele de rată din Next folosesc `X-Real-IP` (setat de nginx) sau **ultima** intrare din `X-Forwarded-For`. Prima intrare e controlată de client și nu se folosește niciodată drept cheie. | `boxmag4/lib/rate-limit.ts` |
| `INV-RATE-LIMITS` | Per IP / 15 min: `POST /api/orders` 10 (aplicat **înainte** de parserul JSON de 25 MB); backend `POST /api/contact` 30 doar pentru apeluri neautentificate; Next `/api/contact` 8, `/api/geocode` 120, `/api/vat-lookup` 60. Depășire → 429. Limita de auth nu se aplică pe `/profile` și `/logout`; pe newsletter citirile și cererile autentificate ca admin nu se numără. | `middleware/rate-limit.ts`, `app.ts`, `boxmag4/lib/rate-limit.ts` |
| `INV-ATTACHMENT-SAFE` | Atașamente comenzi (B2B + checkout): extensie din allowlist (`config/uploads.ts`; fără html/svg/js) altfel 400. La servire, `Content-Type` vine **doar** din extensie (niciodată din tipul trimis de client / stocat); inline doar PDF + imagini raster, restul și tipurile necunoscute/legacy = `attachment` + `application/octet-stream`; mereu `nosniff`, CSP `sandbox` (mai puțin PDF). | `config/uploads.ts`, `orders.route.ts`, `payments.route.ts`, `services/minio.ts` |
| `INV-AUTH-EMAIL-SCOPE` | `GET /api/orders` fără `?email=` = admin only. Cu `?email=` = admin sau user cu email potrivit. | `require-admin-or-user-email.ts` |
| `INV-PASSWORD-RESET` | `POST /api/auth/forgot-password` stochează **doar** sha256 al token-ului (`users.password_reset_token_hash`) + expirare `RESET_PASSWORD_EXPIRES_MINUTES`; token-ul brut există doar în link-ul emailat. `POST /api/auth/reset-password` cere parolă ≥ 6 caractere, respinge token expirat/inexistent și golește hash + expirare la succes (single-use). Cont inexistent sau inactiv → `200 { ok: true, exists: false }` (enumerare acceptată intenționat, ca UI-ul să ofere înregistrare). Fără SMTP → 500. | `auth.route.ts`, `db/migrations/011_add_password_reset_tokens.sql` |
| `INV-AUTH-VERIFY-PROFILE` | `GET /api/auth/verify-email`: creează user din `pending_user_registrations` **sau**, dacă email-ul există deja în `users`, actualizează `password_hash` + profil (`first_name`, `last_name`, `company_name`, `vat_number`, `phone`) + `email_verified_at` / `is_active` din pending, apoi șterge pending. | `auth.route.ts` |

### Fluxuri FE

| ID | Regulă | Cod |
|----|--------|-----|
| `INV-B2B-GUARDS` | `/order-summary` fără draft complet → redirect `/business`. `/business/order-success` fără payload session → redirect `/business`. | `order-summary/page.tsx`, `b2b-order-success.ts` |
| `INV-B2B-SAVED-ADDRESS` | User logat pe `/order-summary` cu adrese în cont: default adresa salvată (shipping); toggle altă adresă / adresă salvată ca la checkout; `POST /api/orders` folosește adresa activă. Guest / fără adrese = formular manual. | `order-summary/page.tsx` |
| `INV-ACCOUNT-ADDRESS-IDENTITY` | Tab Address: `companyName` read-only din profil (edit doar My Account / VAT); `firstName` / `lastName` / `phone` prefilled din profil la adresă nouă, editabile per adresă; create/update trimite `companyName` din profil. | `account/page.tsx` (`AddressTab`) |
| `INV-I18N-URL` | Limba = prefixul din URL: EN fără prefix, RO `/ro/*`, DE `/de/*`. `proxy.ts` face rewrite (URL-ul rămâne) și trimite limba în headerul `x-boxmag-language` (un header trimis de client e ignorat). Cookie-ul `boxmag.language` = ultima limbă vizitată: un URL fără prefix face 307 spre `/ro` / `/de` dacă cookie-ul (sau, la prima vizită, `Accept-Language` al unui browser care nu e bot) cere asta; crawlerii nu sunt redirecționați niciodată. Linkurile interne păstrează prefixul (`@/app/i18n/navigation`). Schimbarea limbii din TopBar = navigare completă pe URL-ul cu alt prefix. Fiecare pagină are titlu/descriere în en/ro/de (`lib/seo-pages.ts`); titlul complet, cu „ | Boxmag”, are cel mult 60 de caractere, iar titlul de produs = numele tipului + materialul (`productSeoTitle`, fără „cutii” repetat); canonical pe propria versiune, hreflang `en` / `ro-RO` / `de` / `x-default` (= EN), iar sitemap-ul listează toate cele 3 versiuni cu `xhtml:link`. `/admin` și `/api` există doar fără prefix (`/ro/admin/*` → 308 `/admin/*`, deci prefixul nu poate ocoli auth). | `proxy.ts`, `app/i18n/routing.ts`, `app/i18n/navigation.tsx`, `lib/seo.ts`, `lib/seo-pages.ts`, `lib/sitemap-build.ts` |
| `INV-SEO-NOINDEX` | `robots.txt` blochează **doar** `/admin/`. Paginile private publice (`/account`, `/checkout`, `/registration`, `/forgot-password`, `/reset-password`, `/verify-email`, `/order-summary`, `/business/order-success`, `/newsletter/unsubscribe`, `/mobile-app-svg`) au meta `noindex, follow` (follow: linkurile din header/footer rămân dofollow) prin `noIndex: true` în `lib/seo-pages.ts` (folosit de `layout.tsx`), în toate cele 3 limbi și **nu** apar în `Disallow` (altfel Google nu poate citi `noindex`). Nu apar nici în sitemap. | `app/robots.ts`, `lib/seo.ts`, `app/**/layout.tsx`, `lib/sitemap-build.ts` |
| `INV-I18N-ERRORS` | Erorile afișate clientului sunt în limba curentă. `message` din API (backend + Next) e doar EN/debug: UI-ul nu-l afișează brut, ci îl mapează la cheie i18n (`localizeApiError` / `apiErrorKey`) sau folosește fallback-ul paginii. `/api/vat-lookup` trimite `code` (`invalid_format`/`unsupported_country`/`not_found`/`lookup_failed`) → `VAT_LOOKUP_ERROR_KEYS`. Orice cheie nouă există în en/ro/de. | `lib/api-error-i18n.ts`, `vat-company.ts`, pagini customer |
| `INV-I18N-ACCOUNT-EMAILS` | Emailurile de cont (verificare la înregistrare, resetare parolă) sunt în limba site-ului de pe care a pornit clientul: frontend-ul trimite `locale` (`en`/`ro`/`de`) în `POST /api/auth/register` și `POST /api/auth/forgot-password`; lipsă sau necunoscut → `en`. Linkul din email păstrează prefixul limbii (`/ro/verify-email`, `/de/reset-password`; EN fără prefix). | `auth.route.ts`, `services/account-email-locale.ts`, `email.ts` |
| `INV-VERIFY-ONCE` | `/verify-email` trimite token-ul (de unică folosință) **o singură dată** per token, chiar dacă efectul rulează de două ori (React Strict Mode în `next dev`, care servește și boxmag.eu): toate rulările așteaptă aceeași cerere, deci un răspuns 400 de la a doua cerere nu mai poate suprascrie succesul. | `app/verify-email/page.tsx` |
| `INV-PREFS-PERSIST` | Moneda (`boxmag.currency`) și țara „Livrare în” (`boxmag.shippingTo`) se citesc din `localStorage` o dată la montare și se scriu **doar** când clientul schimbă selecția (nu dintr-un efect pe valoare, care ar scrie valoarea implicită peste cea salvată sub Strict Mode). | `currency-context.tsx`, `top-bar.tsx` |
| `INV-CATALOG-FRESH` | Catalogul citit pe server pentru `/shop` și `/products/[key]` (carduri, 404, JSON-LD) e ținut în cache cel mult 60 s: modificările din admin (prețuri, tipuri noi / ascunse) apar în magazin în cel mult un minut, la fel ca în coș. | `app/shop/page.tsx`, `app/products/[key]/page.tsx` |
| `INV-VAT-KEEPS-INPUT` | Pe `/order-summary`, VAT lookup / profilul completează adresa, codul poștal, orașul, firma și telefonul **doar** dacă câmpul e gol; ce a tastat clientul rămâne exact cum l-a tastat (fără `trim`), chiar dacă lookup-ul se termină în timpul tastării. | `app/order-summary/page.tsx` |
| `INV-PDP-GROSS` | Prețul cu TVA de pe pagina de produs = total net + TVA pe totalul net rotunjit la cenți (`grossTotalFromNet`), exact ca la checkout; nu preț unitar brut rotunjit × cantitate. | `app/products/[key]/page-client.tsx`, `app/constants/price-tiers.ts` |
| `INV-CONTACT-NEXT` | Formularul de contact trimite **doar** către Next.js `POST /api/contact`, care trimite emailul (Nodemailer). Aceeași rută forwardează payload-ul server-to-server către `POST /api/contact` din backend pentru persistare în `contact_messages` — **best-effort**: dacă backendul pică, emailul tot pleacă și submit-ul rămâne `ok`. Browserul nu apelează niciodată backendul direct pentru contact. Apelul server-to-server poartă credențialul de admin (`x-admin-token` sau cookie de sesiune generat din `ADMIN_PASSWORD`), deci e exceptat de la limita per-IP a backendului — altfel toate mesajele ar veni de pe IP-ul serverului și ar dispărea din inbox peste 30 / 15 min. | `boxmag4/app/api/contact/route.ts`, `contact.route.ts` |
| `INV-NEWSLETTER-UNSUB` | Fiecare email de newsletter are link de dezabonare semnat (HMAC pe email, `USER_SESSION_SECRET`) către `/newsletter/unsubscribe?email=&token=` + header `List-Unsubscribe` one-click (RFC 8058). Pagina cere confirmare explicită (nu dezabonează la încărcare). `POST /api/newsletter/unsubscribe` → `consent = 0` + `unsubscribed_at`; răspunde `ok` și pentru email necunoscut; token greșit → 400. Re-abonarea golește `unsubscribed_at`. | `newsletter.route.ts`, `services/newsletter-token.ts`, `app/newsletter/unsubscribe/page.tsx`, `db/migrations/015_add_newsletter_unsubscribe.sql` |
| `INV-CHECKOUT-TERMS` | Checkout B2C: bifa „Regulament + Politica de confidențialitate” e nebifată implicit și obligatorie; backendul respinge `acceptedTerms !== true` cu 400 `TERMS_NOT_ACCEPTED`. Consimțământul de marketing (`consentEmail` / `consentPhone`) e opțional și nebifat implicit — la checkout și la comanda B2B (`/order-summary`). Nimic nu se trimite automat `true`. | `checkout/page.tsx`, `order-summary/page.tsx`, `payments.route.ts` |
| `INV-ADMIN-MESSAGES` | Inbox mesaje contact = admin only (`requireAdmin`) pe `GET /api/contact`, `GET /api/contact/:id`, `GET /api/contact/reply-senders`, `POST /api/contact/:id/reply`. Reply acceptă `fromKey` ∈ `info` / `b2b` / `orders`; la succes setează `status = 'replied'` + `replied_at` + `replied_from`. Fără SMTP → 503. Status: `new` → `read` (la deschidere detaliu, doar din `new`) → `replied`. | `contact.route.ts`, `admin/messages/page.tsx` |
| `INV-ADMIN-LISTS` | Listele admin (`GET /api/orders`, `/api/contact`, `/api/customers`, `/api/newsletter/subscribers`) au paginare **opt-in** (`page` / `pageSize`, max 100, `meta.total`); fără parametri întorc lista completă. Căutarea `q` e `LIKE` cu `%`/`_`/`\` escapate. `GET /api/orders` ascunde implicit checkout-urile card abandonate (`payment_status = 'failed'` + sesiune Stripe / `items_json`), atât pentru admin cât și pentru client; admin le vede cu `includeAbandoned=true`. `/api/customers` nu selectează coloane de parolă/token. CSV abonați: BOM, quoting RFC 4180, injecție de formule neutralizată. | `utils/list-query.ts`, `orders.route.ts`, `customers.route.ts`, `newsletter.route.ts`, `admin/components/admin-list.tsx` |
| `INV-VAT-MANUAL-NAME` | VIES `valid=true` fără nume (ex. DE/ES) → `/api/vat-lookup` răspunde `ok` + `companyNameUnavailable`; UI afișează mesaj info (user completează numele manual); submit cere nume completat. | `vat-lookup/route.ts`, `vat-company.ts`, checkout/contact/registration/order-summary/account |
| `INV-VAT-LOOKUP-FALLBACK` | VIES indisponibil: pentru RO încearcă ANAF ca sursă primară; dacă tot nu merge (sau non-RO) → `ok` + `companyNameUnavailable` + `lookupUnavailable` (nu 502); UI cere nume manual. VIES `valid=false` rămâne 404 (fără override ANAF). | `vat-lookup/route.ts`, `vat-company.ts`, checkout/contact/registration/order-summary/account |
| `INV-VAT-COMPANY-EDITABLE` | Lookup-ul TVA doar **autocompletează** `companyName`: câmpul e mereu editabil. Autofill scrie doar dacă câmpul e gol sau conține încă valoarea autocompletată anterior (`shouldAutofillCompany`) — nu suprascrie numele tastat de user / din profil / din query. TVA invalid/incomplet sau eroare lookup **nu** golește numele. | `vat-company.ts`, checkout/contact/registration/order-summary/account |

### Ops (nu e2e produs)

| ID | Regulă |
|----|--------|
| `INV-NO-PROD-WIPE` | Nu șterge DB live. `reset_and_seed` / wipe doar local; prod refuză fără `ALLOW_PROD_WIPE=1`. Deploy doar `scripts/deploy.sh`. |

---

## 2. Fluxuri canonice

### B2C

```
/shop → /products/[key] → cart (localStorage) → /checkout
  → POST /api/payments/create-checkout-session → Stripe
  → webhook marks paid → /checkout/success?session_id= (poll read-only, clear cart)
  → /checkout/cancel păstrează cart
```

Așteptări: min qty 100; prețuri cu taxă pe UI; server recalculează la create-session; guest cere email; VAT + shipping obligatorii.

`/shop` afișează **un card per tip de cutie** (nu per dimensiune): tipurile cu mai multe dimensiuni arată numărul de dimensiuni, intervalul și prețul minim, iar cardul duce pe `/products/[key]` unde se alege dimensiunea; doar tipurile cu o singură dimensiune au „Adaugă în coș” direct pe card. Test: `cypress/e2e/shop.cy.ts`.

### B2B

```
/business (Zustand) → /order-summary → POST /api/orders
  → session payload → /business/order-success → (opțional) /registration
```

Așteptări: guards `INV-B2B-GUARDS`; attachment opțional → MinIO; guest OK.

### Auth customer

```
/registration → email verify → /verify-email?token=
  → login pe /account → profile / addresses / orders
  (parolă uitată: /forgot-password → /reset-password?token=)
```

Așteptări: cont inactiv până la verify; verify creează **sau actualizează** `users` din pending (`INV-AUTH-VERIFY-PROFILE`); `INV-GUEST-LINK` la verify și la login; B2C logat setează `user_id` din sesiune. Fail load profil pe `/account` → eroare + retry, fără formular gol editabil.

### Password reset

```
/forgot-password → email cu link → /reset-password?token= → login
```

Așteptări: `INV-PASSWORD-RESET`; token single-use; cont inexistent/inactiv → `exists: false`, fără email.

### Admin

```
/admin/login → cookie → /admin → orders | box-types | shipping-methods | messages
```

Așteptări: middleware pe `/admin/*` except login; UI RO; `INV-STRIPE-LOCK` pe detalii comandă; `INV-ADMIN-MESSAGES` pe inbox contact.

---

## 3. Matrice INV → teste

Legendă: **OK** = există assert; **TODO** = de adăugat; **—** = neaplicabil la acel nivel.

| INV | Unit BE | Unit FE | E2E Cypress | Smoke |
|-----|---------|---------|-------------|-------|
| `INV-QTY-100` | OK `payments`, `box-types`, `price-tiers` | OK `cart_store` | OK `product-detail`, `shop`, `checkout` | — |
| `INV-TIERS` | OK `price-tiers`, `box-types` | — | OK `product-detail` | — |
| `INV-TAX-SERVER` | OK `payments` | — | OK `checkout` (body) | — |
| `INV-CHECKOUT-TIER-300` | OK `payments` | — | OK `checkout` | — |
| `INV-CHECKOUT-TOTALS` | OK `payments` (RON) | — | — | — |
| `INV-PRICE-CHANGED` | OK `payments` | OK `cart_store` | — | — |
| `INV-PENDING-REUSE` | OK `payments` | — | — | — |
| `INV-WEBHOOK-PAID` | OK `payments` (unpaid completed, no downgrade) | — | OK success poll (mock) | — |
| `INV-STRIPE-LOCK` | OK `orders` | — | OK `admin-orders` | — |
| `INV-PAY-STATUS` | OK `orders` | — | — | — |
| `INV-ORDER-STATUS` | OK `orders` | — | OK `admin-orders` | — |
| `INV-ORDER-ARCHIVE` | OK `orders` (filtru opt-in, 401/400/404, fără status) | — | — | — |
| `INV-GUEST-LINK` | OK `auth`, `link-guest-orders`, `payments`, `orders` | — | OK `checkout-guest-create-account`, `b2b-order-success` | — |
| `INV-AUTH-ADMIN` | OK `require-admin` (`x-admin-token`, 503), `session-tokens` | OK `admin-auth` (HMAC vector, logout) | OK `admin-login` (+ logout) | — |
| `INV-AUTH-USER` | OK `auth` login/logout/profile, `session-tokens` | — | OK `login`, `account` | — |
| `INV-AUTH-VERIFY-PROFILE` | OK `auth` verify existing-user update | — | — | — |
| `INV-PASSWORD-RESET` | OK `auth` forgot/reset-password | — | OK `password-reset` | — |
| `INV-NEWSLETTER-UNSUB` | OK `newsletter.route` | — | OK `newsletter-unsubscribe` | — |
| `INV-CHECKOUT-TERMS` | OK `payments` | — | OK `checkout`, `order-summary-edges` | — |
| `INV-ADMIN-MESSAGES` | OK `contact.route` (admin list/detail/reply, 503, read bump) | — | OK `admin-messages` | — |
| `INV-ADMIN-LISTS` | OK `orders` (filters, pagination, abandoned), `admin-lists` | — | OK `admin-orders`, `admin-messages`, `admin-customers-newsletter` | — |
| `INV-AUTH-EMAIL-SCOPE` | OK `require-admin`, `orders` GET `/:id` | — | — | — |
| `INV-SESSION-RESET` | OK `user-session-invalidation` | — | — | — |
| `INV-ADMIN-PASSWORD` | OK `env.production` | — | — | — |
| `INV-CLIENT-IP` | — | OK `rate-limit` | — | — |
| `INV-RATE-LIMITS` | OK `security-hardening`, `rate-limit` | OK `rate-limit` | — | — |
| `INV-ATTACHMENT-SAFE` | OK `security-hardening`, `orders` | — | — | — |
| `INV-B2B-GUARDS` | — | OK `b2b-order-success` | OK `order-summary-guard`, `b2b-order-success` | — |
| `INV-B2B-SAVED-ADDRESS` | — | — | OK `order-summary-saved-address` | — |
| `INV-ACCOUNT-ADDRESS-IDENTITY` | — | — | OK `account-logged-in`, `account-address-cart` | — |
| `INV-I18N-URL` | — | OK `i18n-url` (proxy rewrite/redirect, admin sub prefix, header falsificat, metadata + hreflang, sitemap), `seo-indexing`, `seo-titles` (lungime titluri, titlu produs) | OK `language-i18n`, `smoke` | OK `smoke` |
| `INV-SEO-NOINDEX` | — | OK `seo-indexing` | — | — |
| `INV-I18N-ERRORS` | — | OK `api-error-i18n` (acoperire en/ro/de), `i18n-keys` (orice `t("…")` există în en/ro/de), `vat-company`, `vat-lookup` | OK `contact`, `checkout-payment-result`, `account-logged-in` | — |
| `INV-I18N-ACCOUNT-EMAILS` | OK `auth.route` (locale ro/de → link cu prefix), `account-email-locale` | — | OK `password-reset`, `registration-verify` (body `locale`) | — |
| `INV-VERIFY-ONCE` | — | OK `verify-email-page` (Strict Mode → un singur fetch) | OK `checkout-guest-create-account`, `b2b-guest-create-account` | — |
| `INV-PREFS-PERSIST` | — | OK `currency-context` (RON salvat rămâne sub Strict Mode) | OK `currency-eur-ron` | — |
| `INV-VAT-KEEPS-INPUT` | — | — | OK `order-summary-saved-address` (adresă manuală tastată cu spații) | — |
| `INV-CATALOG-FRESH` | — | — | — | — |
| `INV-PDP-GROSS` | — | OK `price-tiers` (`grossTotalFromNet`) | OK `product-detail` | — |
| `INV-CONTACT-NEXT` | OK `contact.route` (admin inbox) | OK `contact-route` | OK `contact` | — |
| `INV-VAT-MANUAL-NAME` | — | OK `vat-lookup`, `vat-company` | OK `contact` | — |
| `INV-VAT-LOOKUP-FALLBACK` | — | OK `vat-lookup`, `vat-company` | — | — |
| `INV-VAT-COMPANY-EDITABLE` | — | OK `vat-company` (`shouldAutofillCompany`) | OK `registration-verify`, `checkout-guest-create-account`, `checkout-payment-result`, `contact` | — |
| `INV-NO-PROD-WIPE` | OK `env.production`, `prod-wipe-guard` | — | — | — |

---

## 4. Cum rulezi testele

```bash
# Unit backend
cd boxmag-backend && npm test

# Unit frontend
cd boxmag4 && npm test

# Ambele (root)
npm test

# E2E (frontend :3006; multe spec-uri mock; unele cer backend+DB+MinIO)
cd boxmag4 && npm run cypress:run

# Smoke HTTP (servicii pornite)
bash scripts/smoke-http.sh
```

CI: `.github/workflows/test.yml` (PR) = BE unit + FE unit + build.
Smoke Cypress + HTTP: `workflow_dispatch` pe același workflow.
Deploy `main`: `.github/workflows/deploy.yml` = BE unit + FE unit + build, apoi deploy.
