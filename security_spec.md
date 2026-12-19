# ROYAL FOOD WORLD — Firestore Security Specification

## 1. Data Invariants
1. `categories` and `menuItems` are publicly readable catalog documents; only verified administrators may create, update, or delete them.
2. `reservations` contain PII (`phone`, `email`) and are strictly readable only by the owning `userId` or a verified admin.
3. `contactMessages` contain PII (`phone`, `email`) and are strictly readable only by the owning `userId` or a verified admin.
4. `reviews` contain zero PII; only documents with `approved == true` are returned in public list queries.
5. `createdAt` is always bound to `request.time`, and `userId` must match `request.auth.uid`.
6. All string fields enforce explicit `.size()` boundaries, and all document IDs match `^[a-zA-Z0-9_\-]+$`.
7. Update blocks always invoke the entity validation helper and restrict changed keys using `affectedKeys().hasOnly(...)`.
8. Unauthenticated writes are blocked on all collections; no blanket reads exist on PII collections.

## 2. The "Dirty Dozen" Malicious Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated menu write**: Anon writes `/menuItems/butter-chicken`.
2. **Shadow field on reservation**: Signed-in user creates `/reservations/res1` with extra `isAdmin: true`.
3. **Identity spoofing on reservation**: Signed-in user `alice` creates `/reservations/res2` with `userId: "bob"`.
4. **PII leak via reservation list**: User `bob` lists `/reservations` without filtering `userId == "bob"`.
5. **Email spoofing for admin**: User with unverified email `bharatisubrato@gmail.com` (`email_verified: false`) writes `/categories/starters`.
6. **Status shortcut on reservation**: Guest updates their reservation `status` directly from `pending` to `confirmed`.
7. **Timestamp forgery**: User creates `/reviews/rev1` with client timestamp instead of `request.time`.
8. **ID poisoning**: User writes `/reviews/<1500-char-invalid-id>`.
9. **Rating out of bounds**: User creates `/reviews/rev2` with `rating: 99`.
10. **PII leak via contactMessages get**: User `alice` reads `bob`'s `/contactMessages/msg1`.
11. **Value poisoning on update**: User updates `/reviews/rev3` `comment` to a 5000-char string.
12. **Terminal state overwrite**: Guest tries to modify a `cancelled` reservation back to `pending`.
