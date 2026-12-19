# ROYAL FOOD WORLD Durgapur — Post-Launch Checklist

Complete these items within 48 hours of pointing `royalhoteldurgapur.in` live.

## 1. Search Console & Indexing
- [ ] Set `VITE_GSC_VERIFICATION` in production env, rebuild, and verify ownership in **Google Search Console**.
- [ ] Submit `https://royalhoteldurgapur.in/sitemap.xml` inside **Search Console → Sitemaps**.
- [ ] Verify `/checkout`, `/track-order`, `/account`, `/order-confirmation/*`, and `/admin` return `noindex, nofollow` and are excluded by `/robots.txt`.
- [ ] Inspect `/`, `/menu`, and `/order` with Google's **Rich Results Test** to confirm `Restaurant`, `LocalBusiness`, `Menu`, `MenuItem`, `Offer`, `AggregateRating`, `FAQPage`, and `BreadcrumbList` pass with zero errors.

## 2. Google Business Profile (Local SEO — Durgapur / City Centre)
- [ ] Claim or verify **ROYAL FOOD WORLD** at **City Centre, Durgapur, West Bengal 713435**.
- [ ] Match **NAP** identically across Google Business Profile, website footer, JSON-LD, Zomato/Swiggy, and Facebook/Instagram:
  - **Name:** ROYAL FOOD WORLD
  - **Address:** City Centre, Durgapur, West Bengal 713435
  - **Phones:** 8388922869 / 9434384061
  - **Hours:** Daily, 10:00 AM – 3:00 AM
- [ ] Add website URL (`https://royalhoteldurgapur.in/`), direct ordering link (`/order`), and reservation link (`/reservations`).
- [ ] Upload crisp landscape photos of the dining hall, butter chicken, masala dosa, dum biryani, and paneer tikka.

## 3. Analytics & Conversion Tracking
- [ ] Add your GA4 Measurement ID (`VITE_GA4_MEASUREMENT_ID=G-...`) and confirm real-time pageviews appear across SPA routes.
- [ ] Mark key conversions (phone clicks, WhatsApp clicks, table reservations, completed online orders).
- [ ] Restrict your `VITE_GOOGLE_MAPS_API_KEY` by HTTP referrer (`https://royalhoteldurgapur.in/*`) in Google Cloud Console and set a daily billing quota alert.

## 4. Reviews & Reputation Loop
- [ ] Print a small table-tent / receipt QR code linking to `https://royalhoteldurgapur.in/reviews` and your Google Business Profile review link.
- [ ] Reply politely to every guest review within 24–48 hours (moderate submissions under **Admin → Reviews**).
- [ ] Replace the sample invoice GSTIN (`19ABCDE1234F1Z5`) inside **Admin → Coupons & Zones** with your registered GSTIN.

## 5. Backups & Monitoring
- [ ] Confirm daily 4:00 AM SQLite `.backup` and `/uploads` tarball cron jobs succeed and sync off-site.
- [ ] Configure an uptime ping (e.g., UptimeRobot or Better Stack) against `https://royalhoteldurgapur.in/api/health` alerting `bharatisubrato@gmail.com`.
- [ ] Review **Admin → Logs** and **Admin → Sales Reports → Payment Event Log** daily during launch week.
- [ ] Perform one monthly restore test of the latest backup file onto a staging copy.
