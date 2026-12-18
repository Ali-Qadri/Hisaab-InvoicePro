# Hisaab Pakistan — Karachi-first, Pakistan-wide

<p align="center">
  <img src="frontend/public/brand/logo-on-light.png" alt="Hisaab" width="260">
</p>

<p align="center">Invoicing, payments, sales tax reports and FBR Digital Invoicing for Pakistani businesses.<br>
Laravel API · Next.js 15 web app · multi-tenant</p>

![Hisaab dashboard](docs/screenshots/dashboard.png)

A full-stack development foundation for a Pakistani invoicing, tax workflow and business management SaaS.

## What works in the MVP
- Sign up (creates a business workspace and its admin), log in, log out. Sessions expire after 7 days.
- Dashboard: sales, unpaid and overdue amounts, sales tax this month, 6-month trend, setup checklist and recent invoices.
- Customers, suppliers, products & services and branches: search, add, edit, deactivate and reactivate.
- Business profile (NTN, STRN, address) that prints on every invoice.
- Invoices: draft → issue (numbered per fiscal year, e.g. `INV-2026-27-00001`) → partial or full payment (numbered receipts) or void with a reason. Drafts can be edited or deleted; issued invoices are locked. Printable invoice view.
- Reports: sales, sales tax by rate and receivables ageing, for any period.
- FBR Digital Invoicing (PRAL DI API v1.12): each business connects with its own PRAL token (sandbox or production), invoices are checked before issuing, reported to FBR in real time on issue, and printed with the FBR invoice number, QR code and DI logo. See [docs/fbr-digital-invoicing.md](docs/fbr-digital-invoicing.md).
- Super admin (`/super-admin`): platform totals, list of businesses, suspend and reactivate (suspending signs that business out).
- Every business only sees its own data (checked by the end-to-end API test: with the API running, `cd backend && python tests/smoke_api.py .env`).

Not in the MVP yet: further/extra tax, FED and debit/credit notes for FBR, provincial (SRB/PRA/KPRA/BRA) submission, team members and roles, inventory, expenses, credit/debit notes, email, password reset, subscriptions.

## Screenshots

| Landing page | Log in |
| --- | --- |
| ![Landing page](docs/screenshots/landing.jpg) | ![Log in](docs/screenshots/login.jpg) |
| **Invoices** | **Printable sales tax invoice** |
| ![Invoice list](docs/screenshots/invoices.png) | ![Invoice view](docs/screenshots/invoice.png) |
| **Reports** | **Mobile** |
| ![Reports](docs/screenshots/reports.png) | <img src="docs/screenshots/dashboard-mobile.png" alt="Dashboard on mobile" width="260"> |

<sub>All screenshots use made-up demo data.</sub>

## Run locally (Windows, macOS or Linux)
Needs PHP 8.3+ with `pdo_sqlite`, Composer 2 and Node 20+.

```bash
# API: http://127.0.0.1:8000
cd backend
composer install
cp .env.example .env          # then set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD
php artisan key:generate
touch database/database.sqlite   # PowerShell: New-Item database/database.sqlite
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000

# Web app: http://localhost:3000 (second terminal)
cd frontend
npm install
npm run dev
```

The frontend calls `http://localhost:8000/api` unless `NEXT_PUBLIC_API_BASE_URL` is set. `php artisan serve` handles one request at a time, so pages can feel slow in development; use PHP-FPM or Octane in production. For PostgreSQL, set `DB_CONNECTION=pgsql` and the `DB_*` values in `backend/.env`.

## Critical launch limitation
This is a broad, integrated development foundation—not a fully tested, production-certified SaaS. Several module screens are structured UI foundations; their complete create/edit workflows, permissions, exports, notifications and automated tests still need implementation. FBR reporting is built to PRAL's published DI API spec but has not yet been run against PRAL's sandbox with a real token; each business must pass PRAL's sandbox scenarios before using production. Provincial (SRB/PRA/KPRA/BRA) submission is not built. Do not market the platform as FBR-approved or as a licensed integrator until written evidence exists.
