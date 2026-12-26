# Password change and reset: design and plan

Owner's ask (2026-12-26): change the password from the profile page, and reset a forgotten one from the login page. Frames: `Password.html` in the Design System artifact, approved the same day (revision 2).

## Behaviour

**Forgot password** (`/login`, the card changes in place, no new route):

1. "Forgot password?" opens the email step, prefilled with the email already typed.
2. "Send code" asks Neon Auth for a reset code. The next step always follows, whether or not the address has an account.
3. The player fills in the 6-digit code and a new password (8 to 128 characters). "Save and sign in" resets the password, signs in and goes to Home.
4. "Send a new code" repeats step 2 and confirms with "New code sent."

The reset uses a code, not a link: a link opens Safari, not the iOS home-screen app. The address and send time are kept in `localStorage` for 10 minutes, so an app that iOS closed while the player read the mail reopens on the code step. The code and the password are never stored.

**Change password** (`/profile`): a card opens a sheet with the current and the new password. Save is off until the current one is filled in and the new one has 8 characters. Other devices are signed out (`revokeOtherSessions`); this device keeps a new session.

**Errors**: short, and only the field at fault gets the error ring. The error ring has the focus ring's line, glow and size, in coral.

| Neon Auth answer | Field | Message |
| ---------------- | ----- | ------- |
| `INVALID_OTP`, `OTP_EXPIRED`, `USER_NOT_FOUND` | code | Wrong or expired code. |
| `TOO_MANY_ATTEMPTS` | code | Too many tries. Send a new code. |
| `INVALID_PASSWORD` | current | Your current password is incorrect. |
| `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG` | new | Use 8 to 128 characters. |
| HTTP 429 | none | Too many tries. Wait a minute. |
| anything else | none | Could not reach the server. Try again. |

## Transport

Everything goes through the existing `/api/auth` proxy with the Neon Auth client: `forgetPassword.emailOtp`, `emailOtp.resetPassword`, `changePassword`. No Worker route, table or view changes. The client throws on a non-2xx answer, with Better Auth's own code in `error.error.code`.

Neon production has `revoke_sessions_on_password_reset` on since 2026-12-26 (owner's approval): a reset signs every device out. Mails come from Neon's shared sender until a custom SMTP provider is set up.

## Plan

1. `lib/client/auth/password.ts` (three calls), `lib/auth/password-failure.ts` (the table above), `lib/auth/pending-reset.ts` (the 10-minute note), each test first.
2. `loginForm()` gains the steps; `passwordChange()` is new. Test first.
3. `forms/PasswordField.astro`, `forms/CodeField.astro`, `profile/PasswordCard.astro`, `profile/PasswordSheet.astro`, the login card, the ring tokens.
4. Docs: component inventory, style guide, Neon guide, API overview, decision record, context history.
5. Screenshots against the frames, all gates, PR.
