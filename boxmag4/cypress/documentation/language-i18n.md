# Limbă i18n (EN / RO / DE)

**Spec:** `cypress/e2e/language-i18n.cy.ts`  
**UI:** TopBar `Selector` — `boxmag4/app/global/components/top-bar.tsx`  
**State:** `boxmag.language` (localStorage + cookie) via `LanguageProvider`

Viewport ≥ `lg` (TopBar selectors `max-md:hidden`). Cypress default: 1280×800.

---

## Cum funcționează (INV-I18N-URL)

| Acțiune | Efect |
|--------|--------|
| URL fără prefix | Engleză. Dacă cookie-ul `boxmag.language` e `ro`/`de` (sau, la prima vizită, browserul cere RO/DE) → 307 spre `/ro/...` / `/de/...` |
| URL `/ro/...` sau `/de/...` | Proxy face rewrite pe aceeași pagină (URL-ul rămâne), `<html lang>` + texte în limba prefixului, Set-Cookie `boxmag.language` |
| TopBar select EN / RO / DE | `setLanguage` → salvează cookie + localStorage, apoi încarcă aceeași pagină cu alt prefix |
| Linkuri interne | Păstrează prefixul (`Link` din `@/app/i18n/navigation`) |

---

## Scenarii Cypress

### 1. Switch TopBar → RO

1. Visit `/` cu limba EN
2. Select `RO` în selectorul lângă label Language / Limba / Sprache
3. **CHECK:** pathname `/ro`; footer RO (`Informații magazin`, `Compania noastră`)
4. **CHECK:** `localStorage` + cookie = `ro`
5. Visit checkout (guest, cart seed)
6. **CHECK:** stringuri checkout RO (`Coș de cumpărături` / `Sumar comandă`)

### 2. Prefix `/ro/about`

1. Visit `/ro/about`
2. **CHECK:** pathname `/ro/about`, `<html lang="ro">`
3. **CHECK:** cookie `boxmag.language=ro`
4. **CHECK:** heading / text `Despre noi`; selector = `RO`

### 3. Prefix `/de/shop`

1. Visit `/de/shop` (API box-types mock ok)
2. **CHECK:** pathname `/de/shop`, `<html lang="de">`, footer are link `/de/about`
3. **CHECK:** cookie `de`
4. **CHECK:** UI DE (`Verpackungen für E-Commerce` / `BoxFix Produkte` / `Sprache`); selector = `DE`

### 4. Persist după reload

1. Switch TopBar → `DE`
2. **CHECK:** pathname `/de`
3. Reload
4. **CHECK:** tot DE (selector, footer, storage, cookie)
5. Visit `/about` → **CHECK:** redirect la `/de/about`

---

## Selectori utili

```ts
cy.contains("span", /Language|Limba|Sprache/i).parent().find("select")
```

Opțiuni: `EN` | `RO` | `DE` (uppercase în `<select>`).

---

## Rulare

```bash
cd boxmag4
npx cypress run --spec cypress/e2e/language-i18n.cy.ts
```

Frontend pe `:3006`. DB reset la start (ca restul suitei) — acest spec nu depinde de date DB.
