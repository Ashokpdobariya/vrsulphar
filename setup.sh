#!/usr/bin/env bash
# One-time setup: creates the Laravel app, drops in our files, migrates and seeds.
set -e
cd "$(dirname "$0")"

composer create-project laravel/laravel backend
cd backend
php artisan install:api --no-interaction
composer require barryvdh/laravel-dompdf --no-interaction   # invoice PDF
cp -r ../backend-overlay/. .

sed -i 's#^APP_URL=.*#APP_URL=http://localhost:8000#' .env
grep -q FRONTEND_URL .env || echo 'FRONTEND_URL=http://localhost:5173' >> .env
# Seller details on invoices (edit these!)
cat >> .env <<'ENV'
COMPANY_NAME="Your Company Pvt. Ltd."
COMPANY_ADDRESS="Plot No. 1, GIDC, Ahmedabad, Gujarat 380001"
COMPANY_STATE=Gujarat
COMPANY_GST=24XXXXXXXXXXXZ5
COMPANY_BANK="Bank name, A/c no., IFSC"
ENV
# Emails (verification link + 2FA code) go to storage/logs/laravel.log until you set real SMTP
sed -i 's#^MAIL_MAILER=.*#MAIL_MAILER=log#' .env

touch database/database.sqlite
php artisan migrate --seed --force
cd ../frontend && cp -n .env.example .env && npm install
echo "Done. Run: (cd backend && php artisan serve)  and  (cd frontend && npm run dev)"
