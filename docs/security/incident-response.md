# Incident response

## Severity

| Level | Examples                                                          | Acknowledge    | Updates          |
| ----- | ----------------------------------------------------------------- | -------------- | ---------------- |
| SEV-1 | Cross-tenant exposure, breach, data loss, full outage             | 15 minutes     | Every 30 minutes |
| SEV-2 | Major feature down, exploitable vulnerability, severe degradation | 30 minutes     | Every 2 hours    |
| SEV-3 | Partial degradation with workaround                               | 1 business day | Daily            |
| SEV-4 | Minor                                                             | Backlog        | As needed        |

Times are proposed and assume an on-call rota that does not exist yet.

## Roles

Incident commander (decides), operations (changes systems), communications (customers, legal), scribe (timeline). In a small team one person may hold several, but the commander is named explicitly.

## Process

1. **Detect and declare.** Open a private incident channel and record. Over-declaring is fine.
2. **Contain.** Revoke credentials, disable the feature or tenant access, isolate hosts. For suspected cross-tenant exposure, disable the affected path immediately.
3. **Preserve evidence.** Snapshot logs and databases before destructive action. Restrict access.
4. **Eradicate and recover.** Fix, verify with a regression test, restore ([backup and DR](../devops/backup-and-disaster-recovery.md)), monitor.
5. **Notify.** Legal decides. GDPR requires notifying the supervisory authority within 72 hours of awareness where applicable; customer contracts may be stricter.
6. **Review.** Blameless write-up within 5 business days for SEV-1 and SEV-2: timeline, causes, impact, actions with owners and dates.

## Playbooks to write before launch

Cross-tenant exposure, leaked secret, account takeover, malicious dependency, database corruption or deletion, regional outage, denial of service.

## Readiness

Keep a contact list (team, providers, legal) available outside production systems. Run a tabletop exercise every 6 months.
