# Bangladesh Source Registry

This project separates Bangladesh medicine sources into three classes:

1. Official manufacturers
2. Medicine directories
3. ePharmacy / marketplace sources

The goal is to avoid mixing authoritative manufacturer data with marketplace listings or directory content.

## Verified sources

| Source | Type | Website | Status | Notes |
| --- | --- | --- | --- | --- |
| MedEx Bangladesh | Directory | https://medex.com.bd | Cookie-gated import | Structured Bangladesh medicine directory. Import remains rate-limited and review-first because MedEx may present CAPTCHA challenges. |
| Arogga | ePharmacy | https://www.arogga.com | Discovery only | Verified Bangladesh e-pharmacy source. Keep it in raw discovery and staging until a compliant adapter is approved. |
| ePharma | ePharmacy | https://epharma.com.bd | Discovery only | Verified Bangladesh online pharmacy source. Treat as marketplace content, not official manufacturer content. |
| MedEasy | ePharmacy | https://medeasy.health | Discovery only | Verified Bangladesh e-pharmacy source. Requires its own source adapter and review policy. |
| Osudpotro | ePharmacy | https://osudpotro.com | Discovery only | Verified Bangladesh pharmacy marketplace source. Requires image/content review before publication. |
| Square Pharmaceuticals | Official manufacturer | https://www.squarepharma.com.bd | Live import | Official manufacturer catalog with phased import support. |
| Incepta Pharmaceuticals | Official manufacturer | https://www.inceptapharma.com | Live import | Official manufacturer catalog with phased import support. |
| ACME Laboratories | Official manufacturer | https://www.acmeglobal.com | Live import | Official manufacturer catalog with phased import support. |
| Eskayef Pharmaceuticals | Official manufacturer | https://www.skfbd.com | Live import | Official manufacturer catalog with phased import support. |
| Drug International | Official manufacturer | https://www.drug-international.com | Live import | Official manufacturer catalog with phased import support. |
| Renata | Official manufacturer | https://www.renata-ltd.com | Live import | Official manufacturer catalog with phased import support. |
| Beximco Pharma | Official manufacturer | https://www.beximcopharma.com | Live import | Official manufacturer catalog with phased import support. |
| ACI Limited | Official manufacturer | https://www.aci-bd.com | Live import | Official manufacturer catalog with phased import support. |

## Policy

- Official manufacturer sources can publish through the phased import workflow after review.
- Directory sources like MedEx stay rate-limited and preserve source URL + sync metadata per field.
- ePharmacy / marketplace sources must enter raw discovery and staging first. They should not publish directly into the live catalog until adapter rules, dedupe rules, and legal review are complete.
