# Deploying Hisaab to cPanel

Layout used here (replace `yourdomain.com` with your domain everywhere):

| What | Address | Folder on the server | Upload |
|---|---|---|---|
| Website (Next.js static export) | `https://yourdomain.com` | `public_html/` | `deploy/hisaab-web.zip` |
| API (Laravel) | `https://api.yourdomain.com` | `hisaab-api/` (outside public_html) | `deploy/hisaab-api.zip` |

The website calls `https://api.<the domain it is opened on>/api` on its own, so nothing needs rebuilding for your domain.

## 1. PHP version (8.3 or newer)
cPanel → **MultiPHP Manager** → set the main domain and `api.yourdomain.com` to **PHP 8.3** (or 8.4).
In **Select PHP Version → Extensions** (or MultiPHP INI), make sure these are on: `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `fileinfo`, `bcmath`, `curl`, `intl`.

## 2. Database
cPanel → **MySQL® Databases**:
1. Create database, e.g. `hisaab` (cPanel makes it `cpuser_hisaab`).
2. Create user with a strong password.
3. **Add User To Database** → tick **ALL PRIVILEGES**.

## 3. API subdomain
cPanel → **Domains** → **Create A New Domain** → `api.yourdomain.com`.
Leave "Share document root" unticked. This cPanel forces the document root inside `public_html`, so set it to **`api.yourdomain.com`** (becomes `public_html/api.yourdomain.com`).
Only the 3 small web-entry files go there; the app code stays outside `public_html` so `.env` can never be downloaded.

## 4. Upload the API
1. **File Manager** → home folder (house icon, `/home/cpuser`) → **+ Folder** → `hisaab-api`.
2. Open `hisaab-api/`, upload `deploy/hisaab-api.zip` → right-click → **Extract** here. You should now see `hisaab-api/app`, `hisaab-api/vendor`, `hisaab-api/storage`.
3. Open `public_html/api.yourdomain.com/`, upload `deploy/hisaab-api-web.zip` → **Extract** here. You should see `index.php`, `robots.txt`, `.htaccess`. (Its `index.php` loads the app from `~/hisaab-api`.)
4. Settings (top right) → tick **Show Hidden Files**. Copy `.env.production.example` to `.env` and edit it: database name/user/password, `APP_URL`, `CORS_ALLOWED_ORIGINS`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`.

## 5. Finish the API in Terminal
cPanel → **Terminal** (or SSH):

```bash
cd ~/hisaab-api
php -v                                   # must say 8.3 or newer
php artisan key:generate --force
php artisan migrate --force
php artisan db:seed --force              # creates the super admin from .env
php artisan config:cache && php artisan route:cache
chmod -R 775 storage bootstrap/cache
```

Check: open `https://api.yourdomain.com/api/health` → should show `"status":"ok","database":"ok"`.

## 6. Upload the website
1. **File Manager** → `public_html/`. Move or delete the host's default `index.html` / `cgi-bin` placeholder if any (keep anything you still need).
2. Upload `deploy/hisaab-web.zip` → **Extract** into `public_html/`. You should see `public_html/index.html`, `public_html/_next/`, `public_html/.htaccess`.

## 7. SSL
cPanel → **SSL/TLS Status** → **Run AutoSSL** so both `yourdomain.com`, `www.yourdomain.com` and `api.yourdomain.com` have certificates. Both `.htaccess` files force HTTPS.

## 8. Test
1. `https://yourdomain.com` loads.
2. Sign up a business, create a customer and an invoice, open it, edit the draft.
3. Log in as the super admin at `https://yourdomain.com/login`.

## Troubleshooting
| Symptom | Fix |
|---|---|
| "We couldn't reach Hisaab" on login/signup | API is down or blocked by CORS. Open `/api/health`; check `CORS_ALLOWED_ORIGINS` in `.env` exactly matches the site (`https://yourdomain.com`, no trailing slash), then `php artisan config:cache`. |
| 500 error on the API | Look at `hisaab-api/storage/logs/`. Usually wrong DB details in `.env`, PHP older than 8.3, or `storage` not writable. |
| Logged in, then thrown back to login | The host strips the `Authorization` header. Confirm `hisaab-api/public/.htaccess` was uploaded (hidden file). |
| Changed `.env` but nothing changed | Run `php artisan config:cache` again. |

## Updating later
- Website: on your PC run `cd frontend; npm run build`, then zip `frontend/out` with
  `cd out; tar -a -cf ..\hisaab-web.zip * .htaccess` (Windows' own "Send to → Compressed folder" can produce paths cPanel extracts wrongly), upload and extract over `public_html/`.
- API: upload changed files, then `php artisan migrate --force && php artisan config:cache && php artisan route:cache`.
