# Smoke CI

**Spec:** `cypress/e2e/smoke.cy.ts`  
**SoT:** `INV-I18N-URL`

---

## Scenarii

1. Home se încarcă; CTA vizibil
2. `/ro/about` rămâne `/ro/about`, `<html lang="ro">` + cookie `boxmag.language=ro`

---

## Rulare

```bash
npx cypress run --spec cypress/e2e/smoke.cy.ts
```
