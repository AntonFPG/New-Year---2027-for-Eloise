# Firestore Security Specification

## 1. Data Invariants
1. Every document in `/spaces/{ownerId}` and its subcollections (`memories`, `photos`, `resolutions`, `reasons`) belongs strictly to the authenticated, email-verified user whose `request.auth.uid == ownerId`.
2. Subcollection documents (`memories`, `photos`, `resolutions`, `reasons`) can only be created or accessed when the parent `/spaces/{ownerId}` document exists and is owned by `request.auth.uid`.
3. `ownerId` and `createdAt` are immutable after document creation.
4. `createdAt` on create and `updatedAt` on create/update must equal `request.time` (server timestamp).
5. All string fields enforce explicit minimum and maximum lengths; IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars); photo URLs block `javascript:` and `data:` schemes; enums strictly validate allowed categories.
6. No shadow or ghost fields may be written on create (`hasOnly`) or update (`affectedKeys().hasOnly`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/spaces/user_a` -> DENIED.
2. **Cross-user read/write**: Authenticated `user_b` attempting to read or write `/spaces/user_a/memories/mem_1` -> DENIED.
3. **Unverified email write**: Authenticated user with `email_verified == false` attempting to create `/spaces/user_a` -> DENIED.
4. **Identity spoofing**: `user_a` creating `/spaces/user_a/memories/mem_1` with `{ ownerId: "user_b", ... }` -> DENIED.
5. **Shadow/Ghost field injection**: `user_a` creating `/spaces/user_a` with an extra field `{ isAdmin: true }` -> DENIED.
6. **Orphaned subcollection create**: `user_a` creating `/spaces/user_a/memories/mem_1` before `/spaces/user_a` exists -> DENIED.
7. **ID poisoning**: `user_a` writing to `/spaces/user_a/memories/invalid$id!with*badchars` or a 200-char ID -> DENIED.
8. **Client-forged timestamp**: `user_a` creating a memory with a forged past `createdAt` instead of `request.time` -> DENIED.
9. **Immortal field mutation**: `user_a` updating a memory and changing `ownerId` or `createdAt` -> DENIED.
10. **Value poisoning on update**: `user_a` updating `hearts` on a memory to a string `"999"` or negative number `-5` -> DENIED.
11. **Oversized string / Denial of Wallet**: `user_a` submitting a 10,000-char `title` or `story` exceeding schema `maxLength` -> DENIED.
12. **Unsafe photo URL scheme**: `user_a` creating a photo with `imageUrl: "javascript:alert(1)"` -> DENIED.
