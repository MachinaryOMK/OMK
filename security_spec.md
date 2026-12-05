# Security Specification for ARANET CMMS Enterprise

This is a target specification, not a claim that every rule below is currently enforced. The current `firestore.rules` requires sign-in for operational collections, restricts profile reads to the owner/admin, and restricts deletes to admins. Operational data is still shared among signed-in users; site-level isolation and the transition/immutability constraints below remain unimplemented.

## 1. Data Invariants
1. `User`: Only the authenticated user or an Admin can write or update their profile. User ID must equal `request.auth.uid` or user is Admin.
2. `MachineryAsset`: Industrial assets can be viewed by all signed-in users in the factory, and mutated by authorized maintenance personnel and admins.
3. `WorkOrder`: Can be created by authorized personnel; status transitions follow valid order flows; cannot modify immutable creation fields.
4. `PreventiveTask`: PM schedules can only be updated with valid checklist statuses ('pass', 'fail', 'warn', 'pending').
5. `SparePart`: Stock modifications must ensure valid positive quantities and valid prices.
6. `IncidentReport`: Operators can file incident reports; once converted to a Work Order, linked work order ID is preserved.

## 2. The "Dirty Dozen" Threat Payloads
1. Unauthorized user profile creation for another UID.
2. Escalation to admin role via client payload injection.
3. Overwriting immutable `createdAt` timestamp in work orders.
4. Setting asset runningHours to negative or non-numeric values.
5. Deleting core machinery assets without admin permissions.
6. Malicious oversized payload (Denial of Wallet).
7. Invalid status transition shortcutting.
8. Injection of unverified arbitrary keys into spare parts.
9. Modifying completed work orders after terminal state lock.
10. Unauthenticated client reading private PII records.
11. Operator incident spoofing with invalid characters in ID.
12. Orphaned work order pointing to non-existent asset.
