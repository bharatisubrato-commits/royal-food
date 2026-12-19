# ROYAL FOOD WORLD Durgapur — Admin & Razorpay Setup Guide

## 1. Access & Roles (`/admin`)
Open `/admin` (or click **Staff Portal** in the footer). All sessions use bcrypt password hashing (12 rounds) and in-memory JWT Bearer authentication.

| Role | Capabilities |
| :--- | :--- |
| **Owner** | Full access: Live Orders, Refunds, Coupons/Zones, GST config, Sales Reports & CSV export, Reservations, Messages, Reviews, WebP Media, SEO, Site Settings, Users & Roles, Logs |
| **Manager** | Live Orders, Refunds, Coupons/Zones, GST config, Sales Reports & CSV export, Reservations, Messages, Reviews, WebP Media, SEO |
| **Staff** | Live Orders (accept/reject, prep time, assign delivery staff, mark status, print KOT/Invoice), Reservations, Messages, Reviews |

> **Delivery Staff:** Create active staff accounts under **Users & Roles** (`Staff` role). Those accounts automatically appear in the **Assign Delivery Staff** dropdown inside **Live Orders**.

---

## 2. Live Orders Workflow
1. Open **Admin → Live Orders**. Auto-refresh polls every 15 seconds (toggleable).
2. Keep **Sound On** enabled — a chime plays whenever a new `received` order arrives.
3. For each new order:
   - Enter **Prep time (minutes)** and click **Accept Order** → moves to `preparing` and emails/prepares WhatsApp status update.
   - Click **Reject** and enter a reason → moves to `cancelled`.
4. Select a team member from **Assign Delivery Staff** (for delivery orders).
5. Advance orders: **Mark Out for Delivery / Ready** → **Mark Completed** (completing a COD order automatically records cash payment as `paid`).
6. Click **KOT** for a kitchen preparation slip (no pricing) or **GST Invoice** for a customer tax invoice showing CGST/SGST and your configured GSTIN, then click **Print** (`window.print()`).
7. **Pause Ordering:** Owner/Manager can click **Pause Ordering** during peak rush. Customers immediately see a banner and checkout blocks new orders until resumed.
8. **Refunds:** Owner/Manager can click **Refund** on any captured Razorpay order. Full refunds call Razorpay's `/v1/payments/{id}/refund` API, update `payments` & `orders`, and record an audit row in `payment_events`.

---

## 3. Coupons, Delivery Zones & GST
Open **Admin → Coupons & Zones**:
- **GST Config:** Set total restaurant GST % (default `5%`, split evenly into CGST `2.5%` + SGST `2.5%`) and replace the sample GSTIN (`19ABCDE1234F1Z5`) with your registered GSTIN.
- **Delivery Zones:** Pre-seeded Durgapur pincodes:
  - `713435` City Centre — Min ₹199, Fee ₹30, Free ≥ ₹699, 30m
  - `713216` Benachity — Min ₹249, Fee ₹40, Free ≥ ₹799, 35m
  - `713212` Bidhannagar — Min ₹249, Fee ₹35, Free ≥ ₹799, 35m
  - `713201` Steel Township — Min ₹299, Fee ₹45, Free ≥ ₹899, 40m
  - `713209` Muchipara — Min ₹299, Fee ₹50, Free ≥ ₹999, 45m
- **Coupons:** Pre-seeded starter codes (`ROYAL10`, `BIRYANI50`, `FIRSTORDER`). All discounts are recalculated authoritatively in integer paise on the server.

---

## 4. Daily Sales Reports & CSV Export
Open **Admin → Sales Reports** (Owner/Manager):
- Filter by `7`, `14`, `30`, or `90` days.
- Inspect gross sales, GST collected, Razorpay paid online vs COD volume, refunds, and failed payment counts.
- Review the **Recent Payment Event Log** for client verifications, webhook callbacks, and refunds.
- Click **Export CSV** to download an Excel-safe report (spreadsheet formula-injection characters are automatically escaped).

---

## 5. Razorpay Test-Mode Setup
Razorpay keys are read strictly from server environment variables (`process.env`). Never commit keys to git or place `KEY_SECRET` / `WEBHOOK_SECRET` in frontend `VITE_*` variables.

1. Sign in to the [Razorpay Dashboard](https://dashboard.razorpay.com/) and toggle **Test Mode** ON.
2. Go to **Account & Settings → API Keys → Generate Test Key**:
   - Copy **Key Id** (`rzp_test_...`) → set `RAZORPAY_KEY_ID`.
   - Copy **Key Secret** → set `RAZORPAY_KEY_SECRET`.
3. Go to **Account & Settings → Webhooks → Add New Webhook**:
   - **Webhook URL:** `https://<your-deployed-domain>/api/ordering/webhooks/razorpay`
   - **Secret:** Generate a strong random string → set `RAZORPAY_WEBHOOK_SECRET`.
   - **Active Events:** Select `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, and `refund.processed`.
4. Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` as server environment variables / Secrets in AI Studio and restart the server.
5. **Testing payments in Checkout (`/checkout`):**
   - Select **Razorpay Online**.
   - Use Razorpay test UPI ID `success@razorpay` (or `failure@razorpay` to test failure handling).
   - Or use Razorpay's published test card numbers in the checkout modal.
   - Verify the order appears under **Admin → Live Orders** as `paid` and the webhook event appears under **Sales Reports → Payment Event Log**.

> **Note:** When Razorpay environment variables are unset, Checkout disables online payment gracefully and keeps **Cash on Delivery** fully operational.

---

## 6. Database Migration & Order Security Notes
- New schema migration: `server/migrations/003_online_ordering.sql` (`customers`, `addresses`, `delivery_zones`, `coupons`, `orders`, `order_items`, `payments`, `payment_events`).
- Applied automatically at server boot or manually with `npm run migrate`.
- All prices, coupons, delivery fees, and CGST/SGST totals are recalculated on the server in integer paise (`server/orderingPricing.ts`).
- Webhook signature verification uses HMAC-SHA256 with `crypto.timingSafeEqual` against the raw request body, and duplicate events are ignored idempotently via `event_id UNIQUE`.
- Customer JWTs carry `typ: "customer"` and are strictly rejected on all `/api/admin/*` and staff endpoints.
- Cart (`/checkout`), confirmation (`/order-confirmation/*`), tracking (`/track-order`), account (`/account`), and admin (`/admin`) emit `<meta name="robots" content="noindex, nofollow" />`.
