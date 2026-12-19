# ROYAL FOOD WORLD Durgapur

A modern, mobile-first full-stack website for **ROYAL FOOD WORLD**, a North Indian and South Indian restaurant in **City Centre, Durgapur, West Bengal (PIN 713435)**. Open daily from **10:00 AM to 3:00 AM**.

- **Phone:** 8388922869 / 9434384061
- **Brand Palette:** Charcoal Black (`#0E0F0D`), Saffron Yellow (`#F2B705`), Spice Orange (`#E86A17`), Banana-Leaf Green (`#2D8A4E`)

## Architecture
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + React Router
- **Backend:** Express (`server.ts`) running API routes under `/api/*`, Helmet security headers, CSRF HMAC protection, rate limiting, Zod validation, bcrypt password hashing, in-memory JWT Bearer auth, and Nodemailer SMTP + WhatsApp notifications
- **Database & Migrations:** Transactional SQLite (`better-sqlite3`, WAL mode, parameterized queries) with idempotent SQL migrations in `server/migrations/` covering `roles`, `users`, `reservations`, `contact_messages`, `reviews`, `site_settings`, `page_content`, `seo_settings`, `media_uploads`, and `error_logs`
- **Media Optimization:** Multer + `sharp` server-side image compression, resize (max 1600px), and WebP conversion served from `/uploads`
- **Maps:** Google Maps Platform (`@vis.gl/react-google-maps` + Places API + Embed API fallback)
- **SEO:** Semantic HTML5, single `<h1>` per page, dynamic per-route metadata & Open Graph tags, JSON-LD (`Restaurant`, `LocalBusiness`, `Menu`), `sitemap.xml`, `robots.txt`, custom 404 page

## Pages & Access
- **Public:** `/` (Home), `/menu` (30 dishes), `/order` (Online Ordering with cart, item notes, delivery zones & coupons), `/about`, `/gallery`, `/reservations` (live slot availability & double-booking guard), `/events`, `/reviews` (saved to DB), `/contact` (saved to DB + map)
- **Ordering Flows (`noindex`):** `/checkout` (takeaway/delivery, guest or account checkout, Razorpay + COD, server GST calculation), `/order-confirmation/:orderNumber`, `/track-order` (phone-verified live tracking & self-cancel while `received`), `/account` (optional login, saved addresses, order history)
- **Staff Portal (`/admin`, `noindex`):** Role-based access for **Owner**, **Manager**, and **Staff** — includes **Live Orders** (sound alert, accept/reject, prep time, assign delivery staff, printable KOT & GST invoice, pause ordering, refunds), **Coupons & Zones**, and **Sales Reports** with CSV export. See [`ADMIN_GUIDE.md`](./ADMIN_GUIDE.md) for full details and **Razorpay test-mode setup**.

## Environment Variables
Configure in `.env` (or AI Studio Secrets — never commit real secrets):
- `VITE_GOOGLE_MAPS_API_KEY` — Google Maps & Places API key
- `SQLITE_DB_PATH` — path to SQLite DB file (default: `data/royal_hotel.db`)
- `UPLOADS_DIR` — folder for compressed WebP uploads (default: `uploads`)
- `MAX_SEATS_PER_SLOT` — default seat cap per reservation slot (default: `40`)
- `OWNER_EMAIL` — initial Owner email (`bharatisubrato@gmail.com`)
- `OWNER_INITIAL_PASSWORD` — optional; leave blank to use the `/admin` first-run setup UI
- `OWNER_PHONE` — WhatsApp click-to-chat number (`918388922869`)
- `JWT_SECRET` — strong random server secret for signing JWTs (falls back to an ephemeral in-memory secret if unset)
- `JWT_EXPIRES_IN` — token lifetime (default: `12h`)
- `ALLOWED_ORIGINS` — optional comma-separated trusted origins
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — SMTP credentials for owner & guest emails (logged cleanly when unset)
- `RECAPTCHA_SECRET_KEY` — optional Google reCAPTCHA server secret
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — Razorpay API & webhook keys (test mode starts with `rzp_test_`)
- `DEFAULT_GST_PERCENT`, `DEFAULT_MIN_ORDER_RUPEES`, `DEFAULT_DELIVERY_CHARGE_RUPEES`, `FREE_DELIVERY_ABOVE_RUPEES` — online ordering defaults

## Scripts & Verification
```bash
npm run migrate   # Apply SQL migrations (001, 002, 003_online_ordering) and seed baseline data
npm run dev       # Start Express + Vite dev server on port 3000
npm run lint      # TypeScript type-check (tsc --noEmit)
npm run build     # Production Vite build
npm start         # Run production server (node server.ts)
```

## Quick Test Instructions
1. **Run migrations:** `npm run migrate` (applies `001`, `002`, and `003_online_ordering.sql` including `orders`, `order_items`, `payments`, `payment_events`, `coupons`, `delivery_zones`, `customers`, `addresses`).
2. **Test Online Ordering & server pricing:** Open `/order`, add items, enter pincode `713435`, apply `ROYAL10`, proceed to `/checkout`, and verify CGST + SGST breakdown and COD order confirmation.
3. **Test Tracking & Cancellation:** Open `/track-order` with your Order ID and phone number. Verify wrong phone returns `403`, matching phone shows the live timeline, and cancellation succeeds while `received`.
4. **Test Admin Live Orders & Reports:** Sign in at `/admin`, open **Live Orders** to accept/reject, assign delivery staff, print **KOT** / **GST Invoice**, toggle **Pause Ordering**, manage **Coupons & Zones**, and export CSV from **Sales Reports**.
5. **Test Reservations, Contact & Reviews:** Submit `/reservations` twice with the same slot/phone to confirm `409` double-booking guard, then verify `/contact` WhatsApp links and `/reviews` persistence.
