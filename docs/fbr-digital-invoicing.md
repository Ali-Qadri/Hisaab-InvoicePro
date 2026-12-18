# FBR Digital Invoicing

How Hisaab reports sales tax invoices to the Federal Board of Revenue (FBR), and the rules behind it.
Built against PRAL's *Technical Specification for DI API*, version 1.12 (24 July 2025),
published at https://download1.fbr.gov.pk/Docs/20257301172130815TechnicalDocumentationforDIAPIV1.12.pdf.

> Check the current position on fbr.gov.pk before going live. Deadlines and the scope of the rules have changed
> several times since 2025, and some dates below come from secondary sources.

## The rules in short

| Topic | What applies |
|---|---|
| Legal basis | Chapter XIV ("Electronic Invoicing") of the Sales Tax Rules, 2006, under section 23 of the Sales Tax Act, 1990. |
| Who | Sales tax registered persons. SRO 709(I)/2025 (22 Apr 2025) extended it to corporate and non-corporate registered persons. Later SROs (e.g. SRO 1852(I)/2025) set the final phases; by the end of 2025 it covered all registered persons. SROs 1666/1667(I)/2026 reportedly extend it to FED and Islamabad services tax. |
| What | Every sale invoice and debit note must be sent to FBR **in real time** when issued. FBR returns its own invoice number. |
| How | Through software integrated with FBR's system: directly via PRAL (free) or through an FBR-licensed integrator (e.g. Haball). FBR's FAQ says real-time transmission software must be configured by a licensed integrator. |
| Printed invoice | Must carry the **FBR Digital Invoicing System logo** and a **QR code** of the FBR invoice number: QR version 2 (25×25), printed at 1 × 1 inch. |
| Corrections | A reported invoice cannot simply be deleted or voided; issue a debit or credit note against the FBR invoice number. Notes are allowed within 180 days (error 0034). |
| Penalties | Section 33 of the Sales Tax Act sets penalties for not issuing invoices as required. Secondary sources cite amounts from PKR 500,000. |
| Provincial services | SRB, PRA, KPRA and BRA have separate e-invoicing systems for services sales tax. They are not covered by this integration. |

## Before a business goes live (their steps in IRIS)

1. Log in to IRIS (iris.fbr.gov.pk) and open **Digital Invoicing**.
2. Register the ERP/software and request **sandbox** access. PRAL issues a security token per NTN (valid 5 years).
3. Paste the sandbox token into **Business profile → FBR Digital Invoicing** and select *Sandbox*.
4. Run the sandbox scenarios that PRAL lists for the business's activity and sector (spec section 10). Example: a manufacturer in "All Other Sectors" must pass SN001, SN002, SN005, SN006, SN007, SN015, SN016, SN017, SN021, SN022 and SN024.
5. When PRAL clears the scenarios, generate the **production** token in IRIS, paste it in, and switch to *Production*.
6. Download the official **Digital Invoicing System logo** from FBR/PRAL and save it as `frontend/public/brand/fbr-digital-invoicing.png`. Until then, invoices show a plain text mark in its place.

## What Hisaab does

- **Settings**: each business stores its own PRAL token. It is encrypted in the database (Laravel `encrypted` cast with `APP_KEY`), never returned by the API, and never written to logs.
- **Before issuing**: with FBR switched on, issuing is blocked until the details FBR needs are present: seller NTN, province and address; buyer province and address; buyer NTN when the buyer is registered; and an HS/PCT code and unit on every line.
- **On issue**: if *Report invoices automatically* is on, the invoice is sent to `postinvoicedata` straight away. If FBR rejects it or cannot be reached, the invoice stays issued and shows "Rejected by FBR" or "FBR not reached" with FBR's error codes; the user fixes the data and presses **Send to FBR again**.
- **Check with FBR**: calls `validateinvoicedata`, a dry run that FBR does not record.
- **No double reporting**: an invoice is claimed (`fbr_status = submitting`) before the request, and one that FBR has accepted is never sent again.
- **Audit**: every attempt is stored in `fbr_submissions` (request, response, outcome) and in the audit log.
- **Printing**: reported invoices show the FBR invoice number, a 1-inch version 2 QR code, and the DI logo. Sandbox invoices are stamped "SANDBOX TEST: not a valid tax invoice".
- **Voiding**: blocked once an invoice is reported to FBR.

## API mapping (spec section 4.1)

| FBR field | Hisaab source |
|---|---|
| invoiceType | `Sale Invoice` |
| invoiceDate | invoice issue date (`YYYY-MM-DD`) |
| sellerNTNCNIC / sellerBusinessName / sellerProvince / sellerAddress | business NTN (7 digits; the check digit is dropped) or 13-digit CNIC, legal name, province, address + city |
| buyerNTNCNIC / buyerBusinessName / buyerProvince / buyerAddress | customer NTN/CNIC, name, province, address + city |
| buyerRegistrationType | customer "Sales tax status": `Registered` / `Unregistered` |
| scenarioId | sandbox only: from the line's sale type (SN001 or SN002 for standard-rate goods, depending on the buyer) |
| hsCode, productDescription, quantity | line HS code, description, quantity |
| rate | line tax rate as text, e.g. `18%` |
| uoM | line unit; `pcs` → `Numbers, pieces, units`, `kg` → `KG`; anything else is sent as typed |
| valueSalesExcludingST / salesTaxApplicable / totalValues | line value excluding tax / tax / total |
| saleType | product's "FBR sale type", defaulting to `Goods at standard rate (default)` or `Services` |
| furtherTax, extraTax, fedPayable, discount, salesTaxWithheldAtSource, fixedNotifiedValueOrRetailPrice, sroScheduleNo, sroItemSerialNo | sent as 0 / empty |

Endpoints (sandbox adds `_sb`): `https://gw.fbr.gov.pk/di_data/v1/di/postinvoicedata` and `.../validateinvoicedata`,
header `Authorization: Bearer <token>`. A response is only treated as accepted when the header `statusCode` and every
item's `statusCode` are `00` and FBR returned an `invoiceNumber`.

## Not covered yet

- **Further tax** (unregistered buyers), **extra tax**, **FED**, **withholding**, **3rd Schedule retail price**, and **SRO-based reduced or exempt rates**. These need extra line fields; the related sale types are listed, but their amounts are sent as 0, so FBR will reject invoices that require them.
- **Debit and credit notes** to FBR (`invoiceType: "Debit Note"`, `invoiceRefNo`).
- **Reference-list pickers** in the UI. The API proxies them already (`GET /api/integrations/fbr/reference/{provinces|uom|hs-codes|transaction-types|doctypes}`) using the business's own token.
- **Buyer registration check** (STATL / `Get_Reg_Type`) when adding a customer.
- **Province names**: sent exactly as stored ("Sindh", "Punjab", …). Confirm Islamabad Capital Territory, Gilgit-Baltistan and AJK against the provinces reference list in sandbox.
- **Licensing**: if Hisaab will connect businesses to FBR as a hosted service, confirm with FBR/PRAL whether it needs to be a licensed integrator under Chapter XIV, or partner with one.

## Configuration

| Env var | Default | Purpose |
|---|---|---|
| `FBR_DI_ENABLED` | `true` | Server-wide switch. `false` stops all FBR calls. |
| `FBR_DI_BASE_URL` | `https://gw.fbr.gov.pk` | PRAL gateway. |
| `FBR_DI_TIMEOUT` | `30` | Seconds per request. |
