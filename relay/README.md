# Relay

**Time away. Everything covered.**

An interactive time-away operations demo by [Christopher Ramessar](https://cramessar.github.io).

Approving PTO is usually only the first step. Someone still needs to check coverage, arrange a handover, block calendars, configure email replies, and undo the settings on return. Relay brings those steps into one visible workflow.

## What works

- Employee and manager demo views, with full-day and half-day requests.
- Coverage checks by team and half-day, vacation reservations, overlap detection, and handover availability checks in both directions.
- Approve, decline with a reason, change a pending handover contact, and cancel.
- Simulated calendar, email, handover notification, and return jobs with per-step status and receipts.
- Inject an email failure, pause a connection, and retry failed steps without repeating completed work.
- A controllable demo clock for departure and return.
- Team calendar, activity history, JSON activity export, browser persistence, and reset.
- Illustrative Microsoft Graph and Google Workspace API payloads for every request.
- Responsive navigation, native accessible dialogs, keyboard focus styles, reduced-motion support, and Atkinson Hyperlegible Next with a system-font fallback.

## Run locally

No build or dependency install is required. From the `relay` directory, serve the app over HTTP; ES modules cannot run directly from a `file://` URL.

```sh
python -m http.server 4173
```

Open `http://localhost:4173`. Node.js 20+ is needed only for validation:

```sh
npm test
npm run check
```

## Two-minute walkthrough

1. Start as **Manager · Chris**. Review **Maya Chen** and choose **Approve & prepare**.
2. Inspect the four steps. Choose **Simulate departure**, then **Simulate return** to see the lifecycle.
3. Reset the demo using its clock control. Review **Quinn Park**: the assigned contact is away, so approval is blocked. Changing the contact to Eli resolves that problem; approving Maya first leaves a separate minimum-staffing conflict.
4. Open **Avery Wilson** from the dashboard alert. Retry the failed email step. The successful steps retain their receipts and attempt counts.
5. Switch to **Employee · Maya**, request a half-day, and return to the manager view to review it.

## Honest boundaries

This is a static, browser-local product demonstration. There is no real email, calendar, OAuth, shared database, server authorization, or background worker. The role switch is a presentation control. State is stored in localStorage, can be inspected or changed by the browser user, and is not suitable for sensitive employee information.

The sample clock starts at **December 14, 2026, 10 am America/New_York**. It does not advance on its own. Demo people and `northstar.example` addresses are fictional. Production connectors have not been implemented or tested against real accounts. External notification and restoration steps are simulated status transitions, not network operations.

The only external asset request is the optional Google Fonts stylesheet/font; application workflows make no network calls. If unavailable, the system-font fallback remains usable.

## Structure

| File | Responsibility |
| --- | --- |
| `engine.js` | Pure domain functions, policy checks, seeded data, job transitions, timezone handling, API-plan projections |
| `app.js` | Views, routing, dialogs, persistence, and event controller |
| `styles.css` | Responsive visual system |
| `tests/engine.test.mjs` | Behavioral tests for domain and workflow invariants |
| `docs/PRODUCTION_DESIGN.md` | A proposed production architecture, integration boundaries, and hardening work |
| `docs/VALIDATION.md` | Verification results and limits |

The domain layer is independent of the DOM, so the approval rules and job model can be moved behind a real service boundary. The [production design](docs/PRODUCTION_DESIGN.md) explains the remaining work without presenting it as already built.
