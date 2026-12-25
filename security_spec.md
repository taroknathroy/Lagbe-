# Lagbe Firestore Security Specification

## 1. Data Invariants
1. **Owner Integrity**: Every `listings/{listingId}` document must have `owner == request.auth.uid` on create, and `owner` is immutable on update.
2. **Non-Admin Privilege Guard**: On create, non-admin users must set `verified: false`, `status: 'active'`, `ratingSum: 0`, `ratingCount: 0`, and `reportCount: 0`.
3. **Owner-Only Delete & Renew**: Only the listing owner or a verified admin (`taroknathroy7@gmail.com` with `email_verified == true` or `admins/{uid}`) may delete or renew a listing.
4. **Atomic Rating & Report Sync**: Users may rate or report a listing at most once (`ratings/{request.auth.uid}`, `reports/{request.auth.uid}`), and aggregate counters on the parent listing may only increment when the corresponding sub-document is created in the same batch (`existsAfter`).
5. **Banner Revenue Protection**: Only verified admins may create, modify, hide, or clear documents in `banners/{slotId}`.
6. **PII Isolation**: `contactMessages` are strictly write-only for the public and read/delete-only for verified admins. Per-user `ratings` and `reports` documents are readable only by their author or an admin.
7. **Strict Validation**: All IDs match `^[a-zA-Z0-9_\-]+$`, all strings enforce `.size()` limits, phone numbers match `^01[0-9]{9}$`, and `createdAt`/`updatedAt` must equal `request.time`.

## 2. Adversarial Test Cases (Dirty Dozen)
1. **Unauthenticated Delete**: Anonymous client attempts `DELETE /listings/ad1` -> `PERMISSION_DENIED`.
2. **Cross-User Delete**: Signed-in User B attempts `DELETE /listings/ad_owned_by_A` -> `PERMISSION_DENIED`.
3. **Self-Verify on Create**: User A submits `POST /listings/ad2` with `verified: true` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User A submits listing with ghost field `isPremium: true` -> `PERMISSION_DENIED`.
5. **Owner Spoofing**: User A creates listing with `owner: "user-b-uid"` -> `PERMISSION_DENIED`.
6. **Banner Hijack**: Non-admin User A attempts `SET /banners/top-banner` -> `PERMISSION_DENIED`.
7. **Contact Inbox Scraping**: Non-admin User A attempts `LIST /contactMessages` -> `PERMISSION_DENIED`.
8. **Invalid Phone Format**: User A submits listing with `phone: "12345"` -> `PERMISSION_DENIED`.
9. **Spoofed Email Admin**: Attacker with `email: "taroknathroy7@gmail.com"` and `email_verified: false` attempts admin delete -> `PERMISSION_DENIED`.
10. **Fake Rating Inflation**: User A updates `listings/ad_by_B` setting `ratingSum: 500, ratingCount: 100` without creating `ratings/{uid}` -> `PERMISSION_DENIED`.
11. **ID Poisoning**: User A writes to `/listings/$$$bad_id$$$` or >128 char ID -> `PERMISSION_DENIED`.
12. **Client Timestamp Tampering**: User A creates listing with `createdAt` set to a past client date instead of `request.time` -> `PERMISSION_DENIED`.
