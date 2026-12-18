# Hisaab Pakistan — module catalogue

## Website and account access
- Public marketing website, signup and login screens.
- Tenant registration creates a business tenant and initial Business Admin.
- API token authentication endpoints: register, login, logout, current user.
- Super Admin overview and tenant listing API guarded by `super_admin` role.
- Email verification, password reset delivery, MFA and full role/permission editor remain release tasks.

## Business modules
- Business profile and branches.
- Customers, suppliers, products and services.
- Sales invoices, invoice issue/void foundations and FBR submission history.
- Credit notes and debit notes data model.
- Payments received, expense records and stock movement data models.
- Inventory, accounting and audit log foundations.
- SaaS plans, subscriptions and payments schema foundation.

## Tax and reporting
- Separate FBR, SRB, PRA, KPRA and BRA gateway classes.
- FBR Haball onboarding remains pending; provincial connectors fail closed until official API specifications and access are provided.
- Reporting API foundations: overview, sales, tax, invoice register, reconciliation.
- Planned report screens: receivables ageing, branch performance, customer ledger, product performance, payment reporting, exception reporting, tax return workpapers and exports.

## Access roles planned
`super_admin`, `business_admin`, `branch_manager`, `accountant`, `sales_staff`, `inventory_manager`, `viewer`.
Every API endpoint must enforce tenant and branch scope; the current foundation is not a substitute for a full permission audit.
