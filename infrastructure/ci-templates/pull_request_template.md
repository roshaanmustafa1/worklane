## What and why

## Verification

<!-- Commands run and results. State anything not verified. -->

## Security and tenancy

- [ ] Tenant-scoped data is filtered by organization and covered by isolation tests, or not touched
- [ ] Authorization is checked server-side for new or changed entry points
- [ ] Input is validated; responses and logs expose no sensitive data
- [ ] No secrets added
- [ ] New dependencies reviewed, or none
- [ ] Threat note added for a new entry point, role, personal data or integration (`SD-6`)

## Data and release

- [ ] Migration is backward compatible and rollback is described, or no migration
- [ ] Configuration, monitoring and docs updated, or not needed

## Exceptions

<!-- Requirement ID, reason, owner, expiry - or "none". -->
