import type { Metadata } from "next";
import type { Language } from "@/app/i18n/translations";
import { buildMetadata } from "./seo";
import { getRequestLanguage } from "./i18n-server";

/**
 * Title and description of every page, per language (INV-I18N-URL). The
 * `/ro` and `/de` versions need their own text: Google shows these in the
 * results, so a Romanian searcher should get a Romanian title.
 */

type PageText = { title: string; description: string };

type PageSeo = {
  path: string;
  noIndex?: boolean;
  text: Record<Language, PageText>;
};

export const PAGE_SEO = {
  home: {
    path: "/",
    text: {
      en: {
        title: "Corrugated Cardboard Boxes — Manufacturer & Online Shop",
        description:
          "Boxmag manufactures and ships e-commerce corrugated boxes in stock sizes, plus custom B2B orders. Order from 100 pcs with delivery across Europe.",
      },
      ro: {
        title: "Cutii din carton ondulat — producător și magazin online",
        description:
          "Boxmag produce și livrează cutii din carton ondulat pentru e-commerce, pe stoc, plus comenzi personalizate B2B. De la 100 buc., cu livrare în Europa.",
      },
      de: {
        title: "Wellpappkartons — Hersteller & Onlineshop",
        description:
          "Boxmag produziert und versendet Versandkartons aus Wellpappe in Standardgrößen sowie individuelle B2B-Aufträge. Ab 100 Stück, Lieferung in ganz Europa.",
      },
    },
  },
  shop: {
    path: "/shop",
    text: {
      en: {
        title: "Shop Corrugated Boxes — Stock Sizes & Prices",
        description:
          "Browse Boxmag's catalogue of corrugated cardboard boxes. Internal dimensions, cardboard quality and tiered pricing from 100 pcs upwards.",
      },
      ro: {
        title: "Magazin cutii din carton ondulat — dimensiuni și prețuri",
        description:
          "Catalogul Boxmag de cutii din carton ondulat: dimensiuni interioare, calitatea cartonului și prețuri pe praguri de cantitate, de la 100 buc.",
      },
      de: {
        title: "Wellpappkartons kaufen — Größen & Preise",
        description:
          "Der Boxmag-Katalog für Wellpappkartons: Innenmaße, Wellpappenqualität und Staffelpreise ab 100 Stück.",
      },
    },
  },
  business: {
    path: "/business",
    text: {
      en: {
        title: "Custom Boxes for Business — B2B Configurator",
        description:
          "Configure custom corrugated packaging for your business: dimensions, cardboard quality, print and quantity. Get a quote from the Boxmag B2B team.",
      },
      ro: {
        title: "Cutii personalizate pentru firme — configurator B2B",
        description:
          "Configurează ambalaje din carton ondulat pentru firma ta: dimensiuni, calitatea cartonului, imprimare și cantitate. Primești oferta echipei B2B Boxmag.",
      },
      de: {
        title: "Individuelle Kartons für Firmen — B2B-Konfigurator",
        description:
          "Konfigurieren Sie Wellpappverpackungen für Ihr Unternehmen: Maße, Wellpappenqualität, Druck und Menge. Angebot vom Boxmag-B2B-Team.",
      },
    },
  },
  about: {
    path: "/about",
    text: {
      en: {
        title: "About Us — Corrugated Packaging Manufacturer",
        description:
          "Boxmag is the online shop of REKO PACKAGING, a corrugated packaging manufacturer in Radauti, Suceava, serving e-commerce and industrial clients.",
      },
      ro: {
        title: "Despre noi — producător de ambalaje din carton ondulat",
        description:
          "Boxmag este magazinul online al REKO PACKAGING, producător de ambalaje din carton ondulat din Rădăuți, Suceava, pentru clienți e-commerce și industriali.",
      },
      de: {
        title: "Über uns — Hersteller von Wellpappverpackungen",
        description:
          "Boxmag ist der Onlineshop von REKO PACKAGING, Hersteller von Wellpappverpackungen in Rădăuți (Suceava, Rumänien) für E-Commerce- und Industriekunden.",
      },
    },
  },
  contact: {
    path: "/contact",
    text: {
      en: {
        title: "Contact Us — Sales & Support",
        description:
          "Get in touch with the Boxmag team for orders, custom packaging quotes and support. Phone, email and our Radauti, Suceava address.",
      },
      ro: {
        title: "Contact — vânzări și asistență",
        description:
          "Contactează echipa Boxmag pentru comenzi, oferte de ambalaje personalizate și asistență. Telefon, e-mail și adresa noastră din Rădăuți, Suceava.",
      },
      de: {
        title: "Kontakt — Vertrieb & Support",
        description:
          "Kontaktieren Sie das Boxmag-Team für Bestellungen, Angebote für individuelle Verpackungen und Support. Telefon, E-Mail und Adresse in Rădăuți.",
      },
    },
  },
  delivery: {
    path: "/delivery",
    text: {
      en: {
        title: "Delivery of Goods — Shipping Times & Costs",
        description:
          "How Boxmag ships your corrugated boxes: delivery times, courier and pallet shipping methods, and delivery costs to Romania and across Europe.",
      },
      ro: {
        title: "Livrarea mărfii — termene și costuri de transport",
        description:
          "Cum livrează Boxmag cutiile din carton ondulat: termene de livrare, curier sau transport pe palet și costuri de livrare în România și în Europa.",
      },
      de: {
        title: "Lieferung — Lieferzeiten & Versandkosten",
        description:
          "So versendet Boxmag Ihre Wellpappkartons: Lieferzeiten, Paket- und Palettenversand sowie Versandkosten nach Rumänien und in ganz Europa.",
      },
    },
  },
  howToBuy: {
    path: "/how-to-buy",
    text: {
      en: {
        title: "How to Buy — Ordering Guide",
        description:
          "Step-by-step guide to ordering corrugated boxes from Boxmag: choosing a size, minimum quantities, price tiers, payment and delivery.",
      },
      ro: {
        title: "Cum cumpăr — ghid de comandă",
        description:
          "Ghid pas cu pas pentru comanda de cutii din carton ondulat de la Boxmag: alegerea dimensiunii, cantități minime, praguri de preț, plată și livrare.",
      },
      de: {
        title: "So bestellen Sie — Bestellanleitung",
        description:
          "Schritt-für-Schritt-Anleitung zur Bestellung von Wellpappkartons bei Boxmag: Größenwahl, Mindestmengen, Preisstaffeln, Zahlung und Lieferung.",
      },
    },
  },
  corrugatedEnvelopes: {
    path: "/corrugated-envelopes",
    text: {
      en: {
        title: "Corrugated Cardboard Envelopes",
        description:
          "Protective corrugated cardboard envelopes for books, documents and flat products. Rigid, lightweight and ready for e-commerce shipping.",
      },
      ro: {
        title: "Plicuri din carton ondulat",
        description:
          "Plicuri de protecție din carton ondulat pentru cărți, documente și produse plate. Rigide, ușoare și gata pentru expedieri e-commerce.",
      },
      de: {
        title: "Versandtaschen aus Wellpappe",
        description:
          "Schützende Versandtaschen aus Wellpappe für Bücher, Dokumente und flache Produkte. Stabil, leicht und bereit für den E-Commerce-Versand.",
      },
    },
  },
  boxesfefco: {
    path: "/boxesfefco",
    text: {
      en: {
        title: "FEFCO Boxes — Ready-Made Shipping Solutions",
        description:
          "Boxmag's FEFCO box range: ready-made corrugated shipping boxes (BoxFix, FEFCO 201, 427, 703, 710) in stock sizes for e-commerce, from 100 pcs.",
      },
      ro: {
        title: "Cutii FEFCO — soluții de ambalare gata făcute",
        description:
          "Gama de cutii FEFCO Boxmag: cutii de expediere din carton ondulat (BoxFix, FEFCO 201, 427, 703, 710) în dimensiuni standard, de la 100 buc.",
      },
      de: {
        title: "FEFCO-Kartons — fertige Versandlösungen",
        description:
          "FEFCO-Kartons von Boxmag: fertige Versandkartons aus Wellpappe (BoxFix, FEFCO 201, 427, 703, 710) in Standardgrößen für E-Commerce, ab 100 Stück.",
      },
    },
  },
  privacyPolicy: {
    path: "/privacy-policy",
    text: {
      en: {
        title: "Privacy Policy",
        description:
          "How Boxmag (REKO PACKAGING) collects, uses, stores and protects your personal data when you shop or contact us, and your rights under the GDPR.",
      },
      ro: {
        title: "Politica de confidențialitate",
        description:
          "Cum colectează, folosește, stochează și protejează Boxmag (REKO PACKAGING) datele tale personale și ce drepturi ai conform GDPR.",
      },
      de: {
        title: "Datenschutzerklärung",
        description:
          "Wie Boxmag (REKO PACKAGING) Ihre personenbezogenen Daten erhebt, nutzt, speichert und schützt, und welche Rechte Sie nach der DSGVO haben.",
      },
    },
  },
  regulations: {
    path: "/regulations",
    text: {
      en: {
        title: "Terms & Regulations",
        description:
          "The terms and conditions for orders placed in the Boxmag online shop: ordering, prices, payment, delivery, withdrawal, warranty and complaints.",
      },
      ro: {
        title: "Termeni și condiții — regulament",
        description:
          "Termenii și condițiile pentru comenzile din magazinul online Boxmag: comandă, prețuri, plată, livrare, retragere, garanție și reclamații.",
      },
      de: {
        title: "AGB & Bestimmungen",
        description:
          "Die Geschäftsbedingungen für Bestellungen im Boxmag-Onlineshop: Bestellung, Preise, Zahlung, Lieferung, Widerruf, Gewährleistung und Reklamationen.",
      },
    },
  },
  complaintsAndReturns: {
    path: "/complaints-and-returns",
    text: {
      en: {
        title: "Complaints & Returns",
        description:
          "How to file a complaint or return an order placed with Boxmag: deadlines, the information we need, how returns are handled and refunded.",
      },
      ro: {
        title: "Reclamații și retururi",
        description:
          "Cum faci o reclamație sau returnezi o comandă Boxmag: termene, informațiile de care avem nevoie, cum gestionăm retururile și rambursările.",
      },
      de: {
        title: "Reklamationen & Rücksendungen",
        description:
          "So reklamieren Sie eine Boxmag-Bestellung oder senden sie zurück: Fristen, benötigte Angaben, Ablauf von Rücksendungen und Erstattungen.",
      },
    },
  },
  account: {
    path: "/account",
    noIndex: true,
    text: {
      en: {
        title: "My Account",
        description:
          "Your Boxmag customer account: update your profile and company details, manage saved delivery addresses and follow the status of your orders.",
      },
      ro: {
        title: "Contul meu",
        description:
          "Contul tău Boxmag: actualizează profilul și datele firmei, gestionează adresele de livrare salvate și urmărește stadiul comenzilor.",
      },
      de: {
        title: "Mein Konto",
        description:
          "Ihr Boxmag-Kundenkonto: Profil und Firmendaten aktualisieren, gespeicherte Lieferadressen verwalten und Bestellungen verfolgen.",
      },
    },
  },
  checkout: {
    path: "/checkout",
    noIndex: true,
    text: {
      en: {
        title: "Checkout",
        description:
          "Review the boxes in your cart, enter delivery and billing details, choose a shipping method and pay securely by card for your Boxmag order.",
      },
      ro: {
        title: "Finalizare comandă",
        description:
          "Verifică cutiile din coș, completează datele de livrare și facturare, alege metoda de livrare și plătește în siguranță cu cardul.",
      },
      de: {
        title: "Kasse",
        description:
          "Prüfen Sie die Kartons im Warenkorb, geben Sie Liefer- und Rechnungsdaten ein, wählen Sie die Versandart und bezahlen Sie sicher per Karte.",
      },
    },
  },
  registration: {
    path: "/registration",
    noIndex: true,
    text: {
      en: {
        title: "Create an account",
        description:
          "Create a free Boxmag customer account to order corrugated boxes faster, save delivery addresses, track your orders and reorder in one click.",
      },
      ro: {
        title: "Creează un cont",
        description:
          "Cont Boxmag gratuit: comanzi mai repede cutii din carton ondulat, salvezi adresele de livrare, urmărești comenzile și recomanzi dintr-un clic.",
      },
      de: {
        title: "Konto erstellen",
        description:
          "Kostenloses Boxmag-Konto: Kartons schneller bestellen, Lieferadressen speichern, Bestellungen verfolgen und mit einem Klick nachbestellen.",
      },
    },
  },
  forgotPassword: {
    path: "/forgot-password",
    noIndex: true,
    text: {
      en: {
        title: "Forgot password",
        description:
          "Forgot your Boxmag password? Enter the email address of your account and we will send you a secure link to set a new password.",
      },
      ro: {
        title: "Ai uitat parola",
        description:
          "Ai uitat parola contului Boxmag? Introdu adresa de e-mail a contului și îți trimitem un link securizat pentru a seta o parolă nouă.",
      },
      de: {
        title: "Passwort vergessen",
        description:
          "Passwort vergessen? Geben Sie die E-Mail-Adresse Ihres Boxmag-Kontos ein und wir senden Ihnen einen sicheren Link für ein neues Passwort.",
      },
    },
  },
  resetPassword: {
    path: "/reset-password",
    noIndex: true,
    text: {
      en: {
        title: "Reset password",
        description:
          "Set a new password for your Boxmag customer account using the secure link from your email, then sign in to order and track your boxes.",
      },
      ro: {
        title: "Resetează parola",
        description:
          "Setează o parolă nouă pentru contul Boxmag folosind linkul securizat din e-mail, apoi autentifică-te ca să comanzi și să urmărești cutiile.",
      },
      de: {
        title: "Passwort zurücksetzen",
        description:
          "Legen Sie über den sicheren Link aus Ihrer E-Mail ein neues Passwort für Ihr Boxmag-Konto fest und melden Sie sich dann an.",
      },
    },
  },
  verifyEmail: {
    path: "/verify-email",
    noIndex: true,
    text: {
      en: {
        title: "Verify email",
        description:
          "Confirm the email address of your new Boxmag account to activate it, then sign in to order corrugated boxes and track your orders.",
      },
      ro: {
        title: "Confirmă adresa de e-mail",
        description:
          "Confirmă adresa de e-mail a noului cont Boxmag ca să-l activezi, apoi autentifică-te ca să comanzi cutii și să urmărești comenzile.",
      },
      de: {
        title: "E-Mail bestätigen",
        description:
          "Bestätigen Sie die E-Mail-Adresse Ihres neuen Boxmag-Kontos, um es zu aktivieren, und melden Sie sich an, um Kartons zu bestellen.",
      },
    },
  },
  orderSummary: {
    path: "/order-summary",
    noIndex: true,
    text: {
      en: {
        title: "Order summary",
        description:
          "Review your custom corrugated box configuration, add your company and contact details, and send the B2B order request to the Boxmag team.",
      },
      ro: {
        title: "Rezumatul comenzii",
        description:
          "Verifică configurația cutiilor personalizate, adaugă datele firmei și de contact și trimite cererea de comandă B2B către echipa Boxmag.",
      },
      de: {
        title: "Bestellübersicht",
        description:
          "Prüfen Sie Ihre individuelle Kartonkonfiguration, ergänzen Sie Firmen- und Kontaktdaten und senden Sie die B2B-Anfrage an Boxmag.",
      },
    },
  },
  b2bOrderSuccess: {
    path: "/business/order-success",
    noIndex: true,
    text: {
      en: {
        title: "Order request sent",
        description:
          "Your custom box order request was received by Boxmag. Our B2B team will review it and contact you with a price offer shortly.",
      },
      ro: {
        title: "Cererea de comandă a fost trimisă",
        description:
          "Cererea ta pentru cutii personalizate a ajuns la Boxmag. Echipa B2B o analizează și te contactează în curând cu o ofertă de preț.",
      },
      de: {
        title: "Bestellanfrage gesendet",
        description:
          "Ihre Anfrage für individuelle Kartons ist bei Boxmag eingegangen. Unser B2B-Team prüft sie und meldet sich bald mit einem Preisangebot.",
      },
    },
  },
  newsletterUnsubscribe: {
    path: "/newsletter/unsubscribe",
    noIndex: true,
    text: {
      en: {
        title: "Unsubscribe from newsletter",
        description:
          "Manage your Boxmag newsletter subscription: confirm that you want to stop receiving news and offers about corrugated packaging by email.",
      },
      ro: {
        title: "Dezabonare de la newsletter",
        description:
          "Gestionează abonarea la newsletterul Boxmag: confirmă că nu mai vrei să primești pe e-mail noutăți și oferte despre ambalaje din carton.",
      },
      de: {
        title: "Newsletter abbestellen",
        description:
          "Verwalten Sie Ihr Boxmag-Newsletter-Abo: Bestätigen Sie, dass Sie keine Neuigkeiten und Angebote mehr per E-Mail erhalten möchten.",
      },
    },
  },
  mobileAppSvg: {
    path: "/mobile-app-svg",
    noIndex: true,
    text: {
      en: {
        title: "Mobile app preview",
        description:
          "Preview of the Boxmag mobile app interface: browsing corrugated boxes, choosing sizes and ordering packaging from your phone.",
      },
      ro: {
        title: "Previzualizare aplicație mobilă",
        description:
          "Previzualizarea aplicației mobile Boxmag: răsfoiești cutii din carton ondulat, alegi dimensiunile și comanzi ambalaje de pe telefon.",
      },
      de: {
        title: "Vorschau der mobilen App",
        description:
          "Vorschau der mobilen Boxmag-App: Wellpappkartons durchsuchen, Größen wählen und Verpackungen bequem per Smartphone bestellen.",
      },
    },
  },
} satisfies Record<string, PageSeo>;

export type PageSeoKey = keyof typeof PAGE_SEO;

/** Metadata of a page in one language (pure; used by tests and `pageMetadata`). */
export function pageMetadataFor(key: PageSeoKey, language: Language): Metadata {
  const page: PageSeo = PAGE_SEO[key];
  return buildMetadata({
    ...page.text[language],
    path: page.path,
    noIndex: page.noIndex,
    language,
  });
}

/** `generateMetadata` body: metadata of a page in the language of the request URL. */
export async function pageMetadata(key: PageSeoKey): Promise<Metadata> {
  return pageMetadataFor(key, await getRequestLanguage());
}
