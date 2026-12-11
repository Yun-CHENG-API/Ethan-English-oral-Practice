# LingoSpark Firestore Security Specification

## 1. Access Control Matrix

| Collection Path | Unauthenticated | Authenticated Non-Owner / Non-Member | Authenticated Owner (`uid == docId`) | Authenticated Squad Member | Squad Owner |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/users/{userId}` | Deny all | Deny all | `get`, `create`, `update`, `delete` (no `list`) | Deny all | Deny all |
| `/users/{userId}/videoSummaries/{summaryId}` | Deny all | Deny all | `get`, `list`, `create`, `delete` (immutable records) | Deny all | Deny all |
| `/squads/{squadId}` | Deny all | `get` only (with exact 6-char invite code); `list` DENIED; `create` allowed with `ownerId == auth.uid` | N/A | `get` only | `get`, `update` (name/goalLabel/ownerName), `delete` |
| `/squads/{squadId}/members/{memberId}` | Deny all | `create` own doc (`memberId == auth.uid`) only if parent squad exists; `read` DENIED | `get`, `create`, `update`, `delete` own doc | `get`, `list` all members in same squad | `get`, `list`, `delete` any member |

## 2. Security Invariants & Mitigations

1. **Default-Deny Catch-All**: `match /{document=**} { allow read, write: if false; }` is placed at the top of the ruleset.
2. **Zero PII Exposure**:
   - Email, auth tokens, and private account details are never stored in `/squads/{squadId}/members/{memberId}`.
   - `/users/{userId}` is strictly restricted to `isOwner(userId)` with `allow list: if false`.
3. **Invite-Code Privacy**:
   - `/squads/{squadId}` enforces `allow list: if false` so users cannot enumerate all squads. Joining requires knowing the exact 6-character uppercase invite code (`^[A-Z0-9]{6}$`).
4. **Master Gate Membership Check**:
   - Reading teammates in `/squads/{squadId}/members/{memberId}` requires `exists(/databases/$(database)/documents/squads/$(squadId)/members/$(request.auth.uid))`. Leaving or being removed from a squad immediately revokes access.
5. **Email Verification & Strict Schema Validation**:
   - All writes require `request.auth.token.email_verified == true`.
   - Every create and update enforces strict `keys().hasOnly(...)`, type validation, bounded string/array `.size()`, enum whitelists, immutable ownership/ID/createdAt fields, and `request.time` timestamp integrity.
6. **Action-Based Update Whitelists**:
   - Every `allow update` explicitly constrains `request.resource.data.diff(resource.data).affectedKeys().hasOnly([...])`.
