#!/usr/bin/env bash
# Use this ONLY if you already ran setup.sh before (adds products, stock and invoice PDF).
set -e
cd "$(dirname "$0")"
cd backend
composer require barryvdh/laravel-dompdf --no-interaction
cp -r ../backend-overlay/. .
grep -q COMPANY_NAME .env || cat >> .env <<'ENV'
COMPANY_NAME="Your Company Pvt. Ltd."
COMPANY_ADDRESS="Plot No. 1, GIDC, Ahmedabad, Gujarat 380001"
COMPANY_STATE=Gujarat
COMPANY_GST=24XXXXXXXXXXXZ5
COMPANY_BANK="Bank name, A/c no., IFSC"
ENV
php artisan migrate --force
php artisan db:seed --force      # adds sample products (admin users are not duplicated)
php artisan config:clear
echo "Upgrade done. Restart php artisan serve."
