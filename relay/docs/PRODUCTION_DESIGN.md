# Relay: proposed production implementation

This document describes a future implementation. The current app is a working client-side simulation, not an enterprise leave system or a live integration.

## Product intent

Give employees one place to plan time away and give managers one place to understand coverage and approve it. After approval, track the associated calendar, email, handover, and return work independently. An approved request with a failed email update must remain visibly incomplete.

## Current model

Requests move from pending to approved, declined, or cancelled. Approved requests derive a scheduled, away, or completed phase from the simulated clock. Every approval creates four request-scoped job IDs. Successful steps are not repeated on retry; failures remain visible. Cancellation suppresses jobs and releases the reservation.

Half-day slots drive staffing and overlap checks. A leave interval can span non-working days for calendar and email purposes while its balance charge excludes weekends and the two sample holidays. Dates are interpreted in America/New_York; conversion to UTC uses IANA timezone data rather than a fixed offset.

## Proposed system boundary

```mermaid
flowchart TB
  UI[Employee and manager app] --> API[Authenticated application service]
  API --> DB[(Requests and leave ledger)]
  API --> OUT[(Transactional outbox)]
  OUT --> WORK[Scheduled integration workers]
  WORK --> MS[Microsoft Graph]
  WORK --> GOOGLE[Google Workspace]
  WORK --> LOG[(Step results and audit events)]
  LOG --> UI
```

An illustrative stack would be a TypeScript service, PostgreSQL, a durable job queue, and the existing browser UI. This is an implementation option, not an existing dependency or a claim of production readiness.

## Approval and scheduling

1. Validate the authenticated manager’s scope and the employee’s policy. Do not trust a submitted role or employee ID.
2. Within a database transaction, re-evaluate overlapping absences, balances, and staffing. Lock or version the affected team/day allocations so simultaneous approvals cannot both pass a stale coverage check.
3. Store the decision and append outbox records in the same transaction. A worker may pick them up after commit; request approval does not depend on a provider’s uptime.
4. Use a stable job key composed of tenant, request, revision, and operation. Persist provider event IDs, attempt history, and receipts. Recover an ambiguous timeout by checking provider state before re-creating anything.
5. Schedule calendar creation and the mailbox’s next applicable reply window. Mailbox reply settings are a single configuration, not a queue of independent future leave requests. Serialize per mailbox and select the nearest approved window. Reconcile at each boundary; do not overwrite one future vacation with another.
6. On a change or cancellation, invalidate jobs for old revisions and queue compensating actions for created provider resources. Keep compensation failures visible and retryable.
7. On return, restore a captured baseline only if the provider settings still match the values Relay owns. Preserve user edits and newer requests. A simple unconditional “disable all replies” can clobber someone’s manual configuration.

The demo does not model provider-side state snapshots, queue leases, concurrent users, compensation failures, or arbitrary external edits. Its successful restoration status is a simulation of the intended user experience.

## Integration mapping

| Capability | Microsoft 365 | Google Workspace |
| --- | --- | --- |
| Calendar absence | Graph event creation, `showAs: oof`, private sensitivity | Calendar event with `eventType: outOfOffice` where supported |
| Email reply | Graph mailbox settings with a scheduled automatic-reply window | Gmail `users.settings.updateVacation` with start/end epoch milliseconds |
| Audience | Internal message and configured external audience | One responder message with domain/contact restrictions |
| Calendar permission | `Calendars.ReadWrite` | Select the least-privilege calendar scope for the chosen deployment model |
| Reply permission | `MailboxSettings.ReadWrite` | `https://www.googleapis.com/auth/gmail.settings.basic` |
| Important boundary | Event creation can send invitations if attendees are included; Relay’s preview includes none | Out-of-office events are limited to supported users and primary calendars |

The demo uses one response message for both providers. It does not promise separate internal/external Gmail templates. It does not claim automatic Teams/Slack presence changes, meeting rescheduling, or cancellation of existing meetings. Google’s sample event explicitly avoids automatic meeting declines.

### Official references consulted

- [Microsoft: update mailbox settings](https://learn.microsoft.com/en-us/graph/api/user-update-mailboxsettings?view=graph-rest-1.0)
- [Microsoft: create event](https://learn.microsoft.com/en-us/graph/api/user-post-events?view=graph-rest-1.0)
- [Google: update vacation settings](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.settings/updateVacation)
- [Google: vacation settings resource](https://developers.google.com/workspace/gmail/api/reference/rest/v1/VacationSettings)
- [Google: calendar status events](https://developers.google.com/workspace/calendar/api/guides/calendar-status)

These references validate the illustrative payload shapes. They are not evidence of live connector testing.

## Data and access

Proposed tables: tenants, employees, teams, schedules, policies, leave_requests, leave_ledger_entries, handovers, approval_decisions, integration_connections, automation_jobs, automation_attempts, provider_resources, and audit_events. Put tenant ownership and record versions on every relevant row. Use immutable ledger entries for balances rather than recalculating a production balance from mutable request history.

Store OAuth material encrypted on the server, separate from browser sessions. Apply least-privilege scopes and organization-approved access. An admin must select the actual delegated or application access model; the demo's role selector provides no security. Enforce request ownership, manager scope, and field visibility on the server.

Keep leave reasons and private handover notes out of public calendar titles and email replies. An employee may intentionally put personal text into a custom reply; the production form should make its selected audience obvious. Retain decision and integration audit history according to the organization’s policy. Do not retain provider tokens or mailbox bodies in diagnostic logs.

## Operational work still needed

- Per-region holidays, variable shifts, hourly absences, leave accrual/carryover, policy versions, and HRIS reconciliation.
- Handover acceptance, manager delegation, escalations, request editing with reapproval, and notifications through a real approved delivery channel.
- Organizational authentication, SSO, server-side authorization, tenant isolation, encryption, backups, and audit export controls.
- Durable scheduling when the app is closed, retry backoff, rate-limit handling, token expiration, disconnected accounts, dead-letter queues, and reconciliation.
- Per-mailbox serialization, conflict-aware restoration, exact provider API validation, and test tenants for both integrations.
- User research and accessibility checks with assistive technologies; the current browser QA is not an accessibility certification.

## Portfolio positioning

**Relay — Time-away operations demo.** Coverage-aware approvals with traceable calendar and email automation, recoverable failures, and a clear return lifecycle. Built to demonstrate product judgment, operational troubleshooting, and software engineering around a real team workflow.

The project is most persuasive when presented with its working walkthrough and its explicit boundaries. Describe it as a demo until secure shared persistence, actual integrations, and production operations exist.
