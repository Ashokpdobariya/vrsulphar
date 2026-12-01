# Agro Admin — Laravel API + React admin panel

Sulphur & pesticide company panel. Roles: **admin**, **subadmin**, **user** (customer).

## Run (Ubuntu)
Needs PHP 8.2+, Composer, Node 18+.

    ./setup.sh                              # creates Laravel in ./backend, migrates, seeds, installs React deps
    cd backend  && php artisan serve        # http://localhost:8000
    cd frontend && npm run dev              # http://localhost:5173

Default logins (change them!):  admin@example.com / Admin@12345 ,  subadmin@example.com / Admin@12345

## Products, stock and invoices
- **Products & stock** (admin/subadmin): product master with SKU, HSN, unit, price, GST %, low-stock level. "Stock" button adds/removes stock and keeps a history.
- Customers pick a product when ordering; the price is locked at order time. Staff can still change the rate until an invoice is issued.
- Stock is deducted when an order is set to **dispatched** (blocked if stock is short) and returned if it is later **cancelled**.
- **Invoice PDF**: available once an order is confirmed. Invoice number `INV-YYYY-0001` is created on first download. Same state as the seller gets CGST+SGST, other states get IGST (customer's state comes from their Company details form).
- Set your own name, address, GSTIN and bank in `backend/.env` (`COMPANY_*`). Sample prices, GST % and HSN codes are only examples: confirm them with your accountant.
- Already ran `setup.sh` earlier? Run `./upgrade.sh` instead of setting up again.

## Public website
Pages: Home, About, Products (live from your product master, no prices), Contact (enquiry form). Enquiries appear for admin/subadmin under **Enquiries** in the panel.
Edit your name, phone, address and about text in `frontend/src/siteConfig.js`.
Address map: website `/`, customer/staff login `/login`, register `/register`, panel `/app`.
Customers log in at `/login`, fill **Company details**, then order. Staff use the same login page.
After updating an existing install run `./upgrade.sh`.

## Emails (verification link + 2FA code)
`MAIL_MAILER=log` is set, so every email is written to `backend/storage/logs/laravel.log`.
Open that file to copy the 6-digit code or the verification link while developing.
For real email set SMTP in `backend/.env` (MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM_ADDRESS).

## Who can do what
| | user | subadmin | admin |
|---|---|---|---|
| Company details form | yes | – | – |
| Place / view own orders | yes | – | – |
| View all customers & orders, change order status/amount | – | yes | yes |
| Add / edit / delete users and subadmins | – | – | yes |

## Production checklist
- `APP_ENV=production`, `APP_DEBUG=false`, MySQL in `.env`, HTTPS
- Restrict CORS origins in `backend/config/cors.php` (`php artisan config:publish cors`)
- Delete or change the seeded admin passwords
- `npm run build` and serve `frontend/dist` (set `VITE_API_URL` first)
