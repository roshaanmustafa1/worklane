# Production readiness checklist

Every item needs evidence (link, test run or record). All must be done, or formally excepted, before real customer data. Tenant isolation cannot be excepted. **Current status: not ready.**

## Security

- [ ] Security owner named; exceptions register current
- [ ] All `TI-*` implemented, `TIT-*` passing, `TIG-*` enforced
- [ ] `AU-*`, `SE-*`, `AZ-*` implemented and tested; MFA enforced for privileged roles
- [ ] Security headers and CSP verified; rate limits verified across instances
- [ ] Independent penetration test done; High and Critical fixed
- [ ] No open High or Critical vulnerabilities past deadline
- [ ] Secrets in a manager, rotation tested, scanning and push protection on
- [ ] `SECURITY.md` and private reporting channel published

## Quality

- [ ] CI templates activated; `main` protected
- [ ] Coverage thresholds met; end-to-end journeys passing
- [ ] Load, soak and noisy-neighbour tests within budget
- [ ] Accessibility checked against WCAG 2.2 AA

## Operations

- [ ] Infrastructure reproducible from code; production access limited and MFA protected
- [ ] TLS, DNS, certificate renewal, WAF or DDoS protection
- [ ] Deploy and rollback rehearsed; migrations tested on production-sized data
- [ ] Logs, metrics, traces, error tracking and external uptime check live
- [ ] Alerts routed to a named on-call person with runbooks
- [ ] Backups running; restore drill passed; RPO and RTO measured
- [ ] Incident plan exercised

## Legal and business

- [ ] Privacy policy, terms, data processing agreement, sub-processor list
- [ ] Data inventory, retention, export and deletion working
- [ ] Dependency licences reviewed; third-party notices shipped
- [ ] Data residency and breach notification obligations confirmed
- [ ] Support contact and status page

## Sign-off

| Area        | Name | Date |
| ----------- | ---- | ---- |
| Engineering |      |      |
| Security    |      |      |
| Product     |      |      |
