# ROYAL FOOD WORLD Durgapur — Production Deployment Guide

This app runs as a single Node.js + Express + Vite full-stack server (`server.ts`) backed by transactional SQLite (`better-sqlite3`, WAL mode) with SQL migrations in `server/migrations/`, plus optional Firebase Firestore sync for the catalog. Below are both recommended production deployment options.

---

## Option A (Recommended): VPS with Nginx, SSL & Automated Backups
Best for persistent SQLite storage, compressed WebP uploads on disk (`/uploads`), WebSockets/polling, and lowest predictable monthly cost.

### 1. Server Setup (Ubuntu 24.04 LTS)
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx certbot python3-certbot-nginx curl build-essential
# Install Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### 2. Deploy the Application
```bash
sudo mkdir -p /var/www/royal-hotel && sudo chown $USER:$USER /var/www/royal-hotel
cd /var/www/royal-hotel
git clone <your-repo-url> .
npm ci
cp .env.example .env
# Edit .env with all production secrets (see Section 3)
npm run migrate
npm run build
pm2 start "npm start" --name royal-hotel
pm2 save && pm2 startup
```

### 3. Domain & Nginx Reverse Proxy + SSL (Let's Encrypt)
Point your DNS `A` records for `royalhoteldurgapur.in` and `www.royalhoteldurgapur.in` to your VPS IP.

Create `/etc/nginx/sites-available/royal-hotel`:
```nginx
server {
    listen 80;
    server_name royalhoteldurgapur.in www.royalhoteldurgapur.in;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
Enable the site and provision free TLS certificates with automatic HTTP→HTTPS redirect:
```bash
sudo ln -s /etc/nginx/sites-available/royal-hotel /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d royalhoteldurgapur.in -d www.royalhoteldurgapur.in --redirect
sudo certbot renew --dry-run
```
> Express (`server.ts`) also enforces a 301 HTTP→HTTPS redirect in `NODE_ENV=production` while exempting `/api/health`, `/api/ordering/webhooks/razorpay`, and localhost.

---

## Option B: Vercel + Managed PostgreSQL (If Migrating Off SQLite)
Vercel serverless functions have an ephemeral filesystem, so **SQLite files and local `/uploads` cannot persist on Vercel**. To host on Vercel:
1. Provision a managed PostgreSQL database (Neon, Supabase, or Railway Postgres) and set `DATABASE_URL` in Vercel **Project Settings → Environment Variables**.
2. Replace `better-sqlite3` calls in `server/db.ts`, `server/routes.ts`, and `server/orderingRoutes.ts` with `pg` (or Prisma/Drizzle) and apply the same table definitions from `server/migrations/001..003`.
3. Move WebP image uploads from local `/uploads` to persistent object storage (Cloudflare R2, AWS S3, or Firebase Storage).
4. Add your domain under **Vercel → Domains** (SSL and HTTP→HTTPS redirects are automatic).
5. Point the Razorpay webhook URL to `https://royalhoteldurgapur.in/api/ordering/webhooks/razorpay`.

---

## 3. Production Environment Variables
Configure in `.env` (VPS) or Secret Manager / platform env vars (never commit `.env`):
```ini
NODE_ENV=production
PORT=3000
APP_URL=https://royalhoteldurgapur.in
ALLOWED_ORIGINS=https://royalhoteldurgapur.in,https://www.royalhoteldurgapur.in

# Strong random secret: generate with `openssl rand -hex 32`
JWT_SECRET=<64-hex-chars>
JWT_EXPIRES_IN=12h

# Database & Uploads
SQLITE_DB_PATH=/var/www/royal-hotel/data/royal_hotel.db
UPLOADS_DIR=/var/www/royal-hotel/uploads

# Owner bootstrap (clear OWNER_INITIAL_PASSWORD after first sign-in or claim via /admin)
OWNER_EMAIL=bharatisubrato@gmail.com
OWNER_PHONE=918388922869
MAX_SEATS_PER_SLOT=40

# Google Maps, GA4 & Search Console
VITE_GOOGLE_MAPS_API_KEY=<restricted-browser-key>
VITE_GA4_MEASUREMENT_ID=G-XXXXXXXXXX
VITE_GSC_VERIFICATION=<search-console-meta-token>

# reCAPTCHA v3/v2 server verification
RECAPTCHA_SECRET_KEY=<secret>
```

---

## 4. Transactional Email Setup (SMTP)
Use a dedicated transactional provider (Brevo, Resend SMTP, AWS SES, or Google Workspace App Password):
```ini
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-verified-sender@domain.com
SMTP_PASS=<app-password-or-smtp-key>
SMTP_FROM="ROYAL FOOD WORLD Durgapur <orders@royalhoteldurgapur.in>"
```
Add matching **SPF**, **DKIM**, and **DMARC** DNS TXT records so reservation and order confirmations land in the inbox instead of spam.

---

## 5. Switching Razorpay from Test Mode to Live Mode
1. Complete KYC & bank verification inside the [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Switch the top toggle from **Test Mode** to **Live Mode**.
3. Go to **Account & Settings → API Keys → Generate Live Key**:
   - Update `RAZORPAY_KEY_ID` (`rzp_live_...`).
   - Update `RAZORPAY_KEY_SECRET` (server-only — **never** expose to frontend).
4. Go to **Account & Settings → Webhooks → Add New Webhook** (Live Mode):
   - URL: `https://royalhoteldurgapur.in/api/ordering/webhooks/razorpay`
   - Generate a fresh random secret → set `RAZORPAY_WEBHOOK_SECRET`.
   - Enable events: `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`.
5. Restart the app (`pm2 restart royal-hotel`).
6. Place one real ₹1–₹20 test order (or low-priced dish), verify payment capture & webhook log in **Admin → Sales Reports**, then trigger a test **Refund** from **Admin → Live Orders**.

---

## 6. Automated Backups (VPS / SQLite)
Use SQLite's safe online `.backup` command via cron (never raw `cp` during writes):
```bash
# Daily at 4:00 AM (after 3 AM closing)
0 4 * * * /usr/bin/sqlite3 /var/www/royal-hotel/data/royal_hotel.db ".backup '/var/backups/royal-hotel-$(date +\%F).db'" && find /var/backups -name 'royal-hotel-*.db' -mtime +30 -delete
0 4 * * * tar -czf /var/backups/royal-uploads-$(date +\%F).tar.gz -C /var/www/royal-hotel uploads && find /var/backups -name 'royal-uploads-*.tar.gz' -mtime +30 -delete
```
Sync `/var/backups` nightly to off-site encrypted storage (S3 / Google Drive / Backblaze B2) and test restoring a backup quarterly.
