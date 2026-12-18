# Backup and disaster recovery

## Objectives (proposed)

| Scenario                       | RPO        | RTO      |
| ------------------------------ | ---------- | -------- |
| Database failure or corruption | 15 minutes | 4 hours  |
| Region loss                    | 1 hour     | 24 hours |

## Backup requirements

- `BK-1` PostgreSQL continuous WAL archiving with point-in-time recovery, plus daily full backups.
- `BK-2` Retention: 35 days point-in-time, 12 monthly copies, unless contracts or privacy law require otherwise.
- `BK-3` Encrypted, stored in a separate account and region, with immutability or object lock. The runtime identity cannot delete backups.
- `BK-4` Object storage is versioned and replicated. Configuration and infrastructure definitions are in Git; secrets have their own recovery procedure.
- `BK-5` Backup failure and backup age are alerted.

## Restore

- `BK-6` Automated monthly restore into an isolated environment with integrity checks (row counts, constraints, RLS present, application smoke test).
- `BK-7` Full disaster recovery drill every 6 months; record achieved RPO and RTO.
- `BK-8` A backup that has not been restored does not count.

## Recovery outline

1. Declare an incident and stop writes.
2. Choose the recovery point before the damage.
3. Restore into a new instance; do not overwrite the damaged one.
4. Verify integrity and isolation (`TIG-1`, `TIG-3`).
5. Reapply deletion requests made after the recovery point.
6. Switch over, rotate credentials if compromise is possible, monitor.

## Single-tenant recovery

A shared schema cannot be restored for one tenant directly. Restore to a side instance and copy that tenant's rows with a reviewed, tested script.
