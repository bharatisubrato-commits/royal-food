# ROYAL FOOD WORLD Durgapur — Final Pre-Launch Testing Checklist

Run through every check below on both **desktop (Chrome)** and **mobile (real Android/iOS device)** before announcing launch.

## 1. Table Reservations (`/reservations`)
- [ ] Load date/time slots and confirm live remaining seat counts match `max_seats_per_slot`.
- [ ] Submit a valid booking → confirm reference code (`RH-...`), owner/customer WhatsApp links, and SMTP emails.
- [ ] Re-submit the **same phone + date + slot** → confirm `409` duplicate-booking rejection.
- [ ] Try booking more guests than remaining seats → confirm seat-limit rejection.
- [ ] Confirm/Cancel the booking inside **Admin → Reservations** and verify seats update immediately.

## 2. Online Ordering (`/order` → `/checkout` → `/track-order`)
- [ ] Search dishes, filter Veg/Non-Veg, add items, adjust quantities, and save cooking notes.
- [ ] Enter an **unserviceable pincode** (e.g., `999999`) → confirm checkout blocks delivery and suggests takeaway.
- [ ] Enter a **serviceable pincode** (`713435`), verify minimum order check, delivery fee, and free-delivery threshold.
- [ ] Apply coupon `ROYAL10` (and test an invalid coupon) → verify server recalculates subtotal, discount, CGST (2.5%), SGST (2.5%), and grand total.
- [ ] Test **Guest checkout** with **Cash on Delivery** → verify Confirmation page shows Order ID, GST breakdown, and WhatsApp link.
- [ ] Test **Customer Account** (`/account`): register, save a delivery address, reload, auto-fill at checkout, and view order history.
- [ ] Open `/track-order` with **wrong phone** → verify `403` protection; with **matching phone** → verify timeline (`received` → `preparing` → `out_for_delivery` → `completed`).
- [ ] Self-cancel an order while `received` → succeeds; verify cancellation is blocked once `preparing`.

## 3. Razorpay Payments & Webhooks (Test Mode → Live Mode)
- [ ] Complete a Razorpay UPI (`success@razorpay`) or test card payment → confirm signature verification sets order to `paid`.
- [ ] Trigger a failed payment (`failure@razorpay`) → verify clean error message and `payment.failed` logged in **Payment Event Log**.
- [ ] Replay the same webhook event twice → confirm duplicate event is ignored idempotently (`duplicate_ignored`).
- [ ] Trigger a **Refund** from **Admin → Live Orders** (Owner/Manager) → verify payment status flips to `refunded` and event is logged.
- [ ] Verify invalid `X-Razorpay-Signature` header is rejected with `400`.

## 4. Admin Operations (`/admin`)
- [ ] Claim or log in as Owner; create a `Manager` and a `Staff` user.
- [ ] Verify `Staff` cannot access **Coupons & Zones**, **Sales Reports**, **Users & Roles**, **Site Settings**, or **Logs**.
- [ ] Keep **Live Orders** open with **Sound On** and place a new order → confirm chime plays within 15s.
- [ ] Accept order with prep time, assign delivery staff, advance statuses, and print **KOT** and **GST Invoice** (verify clean receipt layout with header/footer hidden).
- [ ] Toggle **Pause Ordering** → confirm `/order` shows paused banner and blocks new orders; then resume.
- [ ] Export CSV from **Sales Reports** and open in Excel/Google Sheets to confirm clean columns and GST totals.
- [ ] Upload a JPEG/PNG in **WebP Media** → confirm server converts to WebP and reduces file size.

## 5. Emails, Contact & Reviews
- [ ] Submit `/contact` → confirm message appears in **Admin → Messages**, owner & customer emails arrive (not spam), and WhatsApp link opens.
- [ ] Submit `/reviews` → confirm persistence across reload and toggle Hide/Approve in **Admin → Reviews**.
- [ ] Verify SPF/DKIM/DMARC records pass via Gmail "Show Original" headers.

## 6. Performance, SEO & Mobile Accessibility
- [ ] Run **Lighthouse (Mobile)** on `/`, `/menu`, and `/order`: confirm Performance **90+**, Accessibility **90+**, Best Practices **90+**, SEO **95+**, and **LCP < 2.5s**.
- [ ] Verify single `<h1>` per page, valid `alt` text on all images, keyboard navigation + visible focus ring + Skip-to-content link.
- [ ] Verify header fits on one single row with zero horizontal overflow at `375px`, `768px`, `1280px`, and `1440px`.
- [ ] Verify HTTP URLs redirect `301` to HTTPS in production, and confirm `sitemap.xml` and `robots.txt` load cleanly.
