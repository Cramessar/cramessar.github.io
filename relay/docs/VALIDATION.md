# Validation

## Automated checks

`npm test` passes 18 behavior-focused tests:

- Idempotent approval and job execution.
- Manager/employee command guards in the demo domain layer.
- Unavailable and reverse handover conflicts.
- Minimum staffing re-evaluated after an approval.
- Working-day charges, holidays, and half-days.
- Adjacent morning/afternoon requests versus actual overlap.
- Invalid ranges, weekend boundaries, and elapsed half-days.
- Overlapping requests and insufficient vacation balances.
- Decline and cancellation reservation release.
- Injected failure and retry without repeating successful steps.
- Paused connection recovery and failed jobs persisting through time changes.
- Scheduled, active, and completed lifecycle phases.
- Summer/winter America/New_York UTC conversion.
- Provider payload windows, internal-only audiences, and handover-note exclusion.
- Browser-state JSON serialization and restoration.

`npm run check` checks JavaScript syntax for the UI and domain modules.

## Browser verification

The manager overview and request drawer were visually inspected. Approval, departure, and return were exercised through the actual interface and produced the expected scheduled, active, and completed states.

The interface was also used to submit a morning request with Google Workspace and internal-only replies; switch between manager and employee; cancel the employee request; inspect a blocked handover; decline with a note; retry the seeded email failure; search requests; and reset the sample workspace. The failed email step advanced to its second attempt while the other three steps retained one attempt each.

A 390-pixel iframe viewport was used to inspect the responsive dashboard, native request dialog, navigation, and request table. A grid overflow discovered during this check was corrected. The observed body widths matched their scroll widths (374/374 on the dashboard and 375/375 on requests); the dialog also matched (322/322). The calendar and wide tables retain contained horizontal scrolling.

The inspected console entries were browser-extension metadata errors, not application exceptions. This was not an exhaustive cross-browser or assistive-technology audit.

## Limits

No real mailbox, calendar, OAuth consent, background worker, or multiuser database was tested. Browser role guards do not provide production authorization. localStorage is demonstrative persistence and can be inspected or changed by the user. The app's Google Font is optional; fallback fonts remain available if it cannot load.
