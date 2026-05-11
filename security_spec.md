# Security Specification for Estate Registry

## Data Invariants
1. A property record must always have an `ownerId` matching the user who owns the parent collection path.
2. Timestamps (`dateAdded`, `updatedAt`) must be validated against `request.time`.
3. The `currency` must be exactly 3 uppercase letters.
4. `value` must be non-negative.
5. Users can only read and write their own data.

## The "Dirty Dozen" Payloads (Attack Vectors)

### Identity & Spoofing
1. **The Chameleon Attack**: User A attempts to create a property in User B's collection.
2. **The Owner Swap**: User A attempts to update their own property but change the `ownerId` to User B (e.g. to hide assets).
3. **The Unverified Entry**: An unauthenticated user attempts to read any user's profile.

### Integrity & Schema
4. **Shadow Field Injection**: Adding a field `isVerified: true` to a property record.
5. **The Value Poison**: Setting a property `value` to a string or a negative number.
6. **The Giant's ID**: Using a 10KB string as a document ID to crash queries or inflate costs.
7. **Type Mismatch**: Setting `isTrusteeLocked` (boolean) to a string "true".

### Temporal & State
8. **The Time Traveler**: Setting `dateAdded` to a date in the past or future instead of `request.time`.
9. **The Immutable Break**: Attempting to change `dateAdded` during an update.

### Resource Exhaustion
10. **The Note Flood**: Writing a 1MB string into the `notes` field.
11. **The History Spam**: Creating thousands of history logs for a single property (handled by subcollection, but rate limiting/size checks still applies).
12. **The Blanket Query**: Attempting to list all property entries across all users.

## Rule Hardening Checklist (The Eight Pillars)
- [ ] Master Gate (Relational Sync)
- [ ] Validation Blueprints (Strict Schema)
- [ ] Path Variable Hardening (ID size/format)
- [ ] Tiered Identity Logic
- [ ] Total Array Guarding (Subcollections used instead)
- [ ] PII Isolation
- [ ] Atomicity Guarantee (for history sync if applicable)
- [ ] Secure List Queries (Explicit owner check)
