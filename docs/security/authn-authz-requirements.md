# Authentication and authorization requirements

Prefer a maintained identity provider or library over a custom implementation. That choice belongs to the authentication owner; either way these requirements apply. Password guidance follows NIST SP 800-63B-4 and OWASP.

## Authentication

- `AU-1` Passwords: at least 15 characters when used as the only factor (8 when MFA is enforced), allow at least 64, accept any character, no composition rules, no scheduled rotation, reject known-breached values.
- `AU-2` Hash with Argon2id (at least 19 MiB memory, 2 iterations, parallelism 1) or a stronger tuned setting.
- `AU-3` MFA (TOTP or passkeys) available to all users; required for organization owners, admins and internal staff. Recovery codes are single use and stored hashed.
- `AU-4` Throttle by account and IP with progressive delay. Avoid permanent lockout.
- `AU-5` Login, signup, reset and invitation responses do not reveal whether an account exists.
- `AU-6` Reset, verification and invitation tokens: random (at least 128 bits), stored hashed, single use, expiring (reset 30 minutes, invitation 7 days), bound to the intended email.
- `AU-7` Federated login uses OIDC or OAuth 2.0 authorization code with PKCE, exact redirect URIs, `state` and `nonce`. Do not link accounts on an unverified email.

## Sessions and tokens

- `SE-1` Browser sessions use `__Host-` prefixed cookies with `HttpOnly`, `Secure`, `SameSite=Lax` or stricter. No tokens in `localStorage`.
- `SE-2` New session ID on login and privilege change. Proposed limits: 12 hours idle, 30 days absolute.
- `SE-3` Sessions are revocable server-side: logout, password change, MFA change, member removal.
- `SE-4` If JWTs are used: algorithm allow-list, verify issuer, audience and expiry, access lifetime 15 minutes or less, rotating refresh tokens with reuse detection.
- `SE-5` State-changing cookie-authenticated requests have CSRF protection (SameSite plus origin check or token).
- `SE-6` API keys and personal access tokens: shown once, stored hashed, scoped, expiring, revocable, with a recognizable prefix for secret scanning.
- `SE-7` Inbound webhooks verify signature and timestamp and reject replays.

## Authorization

Proposed roles, pending product approval:

| Capability                               | Owner | Admin | Member | Guest |
| ---------------------------------------- | ----- | ----- | ------ | ----- |
| Delete or transfer organization, billing | Yes   | No    | No     | No    |
| Manage members and settings              | Yes   | Yes   | No     | No    |
| Create projects                          | Yes   | Yes   | Yes    | No    |
| Work in assigned projects                | Yes   | Yes   | Yes    | Yes   |
| View audit log                           | Yes   | Yes   | No     | No    |

- `AZ-1` Authorization is enforced server-side on every request and object. Hidden UI is not a control.
- `AZ-2` Check in order: authenticated, active member of the organization, role permits the action, object is in that organization and visible to the user.
- `AZ-3` Permissions are defined in one policy module; handlers ask it, they do not compare role strings.
- `AZ-4` No user can grant a role above their own or remove the last owner.
- `AZ-5` Role changes take effect on the next request.
- `AZ-6` Internal support access is time-limited, approved, audited and visible to the tenant.

## Audit events

Record actor, organization, action, target, result, IP, user agent, request ID and time for: login success and failure, MFA changes, password reset, session revocation, invitations, role and membership changes, API key lifecycle, exports, deletions, support access. Audit records are append-only; proposed retention 12 months.

## Tests

- A table-driven test covers every role against every permission, including anonymous and removed members.
- Every route is asserted to reject anonymous callers unless on the public allow-list.
- Negative tests cover expired, replayed, tampered and revoked credentials, and rate limits.
