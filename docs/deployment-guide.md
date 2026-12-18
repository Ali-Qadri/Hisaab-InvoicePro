# Local development and deployment

## Local development
1. Install Docker Desktop / Docker Engine with Compose, PHP 8.3 and Node.js 22 for native workflows.
2. Copy `.env.example` to `.env`; set strong unique DB credentials, APP_KEY, CORS_ALLOWED_ORIGINS, and SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD.
3. Run `docker compose up --build`.
4. In another terminal: `docker compose exec api php artisan key:generate`.
5. Run `docker compose exec api php artisan migrate`.
6. Provision a platform administrator using the seeder after setting secure credentials: `docker compose exec api php artisan db:seed --class=Database\\Seeders\\SuperAdminSeeder`.
7. Open `http://localhost:3000`; API health endpoint is `http://localhost:8000/api/health`.

## Production checklist
- Use managed PostgreSQL with private networking, encrypted backups and tested restore.
- Put Next.js and Laravel behind HTTPS reverse proxy/WAF; configure trusted proxies and exact CORS origins.
- Store secrets in a secret manager, rotate API keys and never commit `.env`.
- Enable queue workers, scheduler, logs, alerting, error tracking and uptime monitoring.
- Apply least-privilege database roles and verify tenant isolation with automated negative tests.
- Complete MFA, email verification, password reset, RBAC, audit trail coverage and rate limits.
- Obtain official tax authority and licensed-integrator onboarding; validate each payload in sandbox before production.
- Configure payment gateway merchant credentials before collecting subscriptions.
- Perform security review, penetration test, load test, backup/restore test and legal/privacy review before launch.

This archive is a development foundation and is not production-certified.
