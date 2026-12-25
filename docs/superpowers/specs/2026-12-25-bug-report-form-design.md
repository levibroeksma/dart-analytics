# Bug report form

This spec is for the builder of the in-app bug report form and for the owner who reviews it. Testers report a defect from the app; the report arrives in the owner's mailbox, and the owner files the GitHub issue. Screens: `Bug Report.html` in the Design System artifact. Status: design approved by the owner (2026-12-25); the owner approved building the app side, hidden behind a switch until the Cloudflare setup is done (§ 8).

## 1. Scope

In: a report sheet with two entry points, one authenticated endpoint, one email per report.
Out: storing reports in the database, filing GitHub issues automatically, a form for people without an account, several screenshots, a queue for reports written offline.

## 2. Entry points

| Place | Element |
| ----- | ------- |
| Profile | Card "Found a bug?" under App mode, with a "Report a bug" button |
| Leave game sheet (`ExitModal`, every play screen) | Link "Something wrong? Report a bug" under the actions |
| Play header (`GameLayout`: every game, routines, Quick Subtract) | 44 px circle with a bug icon at the right end, the mirror of the exit button |

In timed games the countdown pill sits left of the bug button and the title is left-aligned; a title that does not fit ends in an ellipsis. The owner chose this over a separate clock row and over a button on the paused screen only. Opening the report pauses the clock, and closing it leaves the game on the paused screen.

The link closes the Leave game sheet and opens the report sheet over the game. Closing the report sheet returns to the game; the session is untouched. The sheet mounts outside any glass surface.

## 3. Fields

| Field | Rule |
| ----- | ---- |
| Where | Select of the last screens visited in this tab, newest first, without Profile; last option "Somewhere else". Defaults to the current play screen, or the newest entry |
| What went wrong | Required after trimming, at most 2000 characters |
| Screenshot | Optional, one image; downscaled in the browser to a JPEG of at most 1600 px on the long side and 1 MB |

"Details sent with your report" unfolds to show the tester everything the app adds.

## 4. Details the app adds

| Detail | Source |
| ------ | ------ |
| Player name and id | Server, from the verified session; never from the body |
| Screen, last screens | Session storage ring of at most 8 paths, without query strings |
| Game or training session id | The game and training stores, when one is open |
| App version | Commit, fixed at build time |
| Device | User agent, viewport size, home-screen app or browser |
| Last failed request | Error code, method, path and request id, recorded by `apiRequest`; request and response bodies are never kept |
| Time and time zone | Browser |

The request id matches the Worker log line, so a server fault can be looked up.

## 5. Endpoint

`POST /api/bug-reports`, class `api-protected`. Handler, service, mail sender; no repository, because nothing is stored. The shared Zod schema bounds every string and the decoded image size, and accepts `image/jpeg` only, checked on the leading bytes too.

| Case | Answer |
| ---- | ------ |
| Sent | `201` with an empty data object |
| Invalid body | `VALIDATION_FAILED` |
| More than 3 reports in a minute from one player | `RATE_LIMITED`, `429`, a new code in the error registry |
| Email refused, or binding or addresses missing | `SERVICE_UNAVAILABLE`; the cause goes to the Worker log |

A failure leaves the text and screenshot in the form. The client never retries on its own, so one press sends at most one email.

## 6. Email

Cloudflare Email Service through a `send-email` binding in `cloudflare.config.ts`, plus a `rate-limit` binding. The repository is public, so both addresses are Worker secrets: `BUG_REPORT_FROM` and `BUG_REPORT_TO`.

- Subject: `Bug: <screen> · <player>`, with line breaks removed.
- Body: plain text only, so a report cannot inject markup. The tester's words first, then the details.
- Reply-To: the tester's address when the verified token carries one.
- Attachment: `screenshot.jpg`.

The Workers Free plan sends to verified destination addresses without a quota. The sender must be on a domain that is onboarded to Email Sending and uses Cloudflare DNS.

## 7. Tests

Schema bounds, service (body, subject, missing configuration, refused send, rate limit), handler, screen ring, last-error record, form state (empty, sending, failure keeps the text, sent), and that the message can only go to the configured address.

## 8. Switch

`PUBLIC_BUG_REPORTS=on`, a build variable. Any other value builds the app without the form, its buttons and its Cloudflare bindings, records no screens or errors, and leaves every header as it was. The endpoint then answers `SERVICE_UNAVAILABLE`. Setup steps: `app/DEPLOYMENT.md` Phase 6.
