# Nationwide tax architecture — Karachi-first

## Authority map
| Code | Jurisdiction | Scope |
|---|---|---|
| FBR | Federal | Federal sales tax and other applicable federal invoice regimes |
| SRB | Sindh | Sindh sales tax on services |
| PRA | Punjab | Punjab sales tax on services |
| KPRA | Khyber Pakhtunkhwa | KP sales tax on services |
| BRA | Balochistan | Balochistan sales tax on services |

Authority selection must be driven by the legal nature of the supply, taxpayer registration, place-of-provision rules, customer/branch facts and current law—not simply the tenant's head-office city.

## Karachi-first rollout
1. FBR: Haball is the proposed licensed integrator; onboarding is pending. Confirm supported business categories, sandbox contract, authentication, idempotency, cancellation/credit-note flow and production approval.
2. SRB: obtain current official SRB/PRAL technical documentation and taxpayer-specific access before implementation.
3. PRA, KPRA and BRA: keep separate adapters and add each production connector only after its official specification and authorization are obtained.

## Design rules
- Never reuse one province's tax rate or payload for another authority.
- Store authority, tax type, taxable value, rate, amount, scenario code and tax date at invoice-tax-line level.
- Store each submission attempt, provider, idempotency key, request/response metadata, status and authority reference.
- Do not store secrets in source control or ordinary logs.
- Use tenant and branch authorization checks for every report and submission.
- Preserve original issued invoices; use legally supported credit/debit note or cancellation workflows rather than destructive edits.
