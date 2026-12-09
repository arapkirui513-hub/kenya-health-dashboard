# Spec: Stop the wake-up ping logging a console error

## Problem

When the dashboard opens, it sends one background request to the backend's `/health` endpoint to start waking it (see `static-snapshot.md`). If the Render backend is asleep, that request can hang until the browser gives up with `net::ERR_TIMED_OUT`. The code ignores the failure, but Chrome still logs a failed request to the console. PageSpeed Insights counts that as "Browser errors were logged to the console", which took Best Practices from 100 to 96 in the run on 9 December 2026 (Performance 99, Accessibility 100, SEO 100).

A browser experiment against a local server that accepts connections and never responds showed:

- a request that is cancelled (aborted) logs nothing to the console
- a request left hanging logs nothing until it finally fails, and then logs an error

## Requirements

1. The wake-up request is cancelled after 5 seconds if it hasn't finished. By then it has reached Render and started the wake-up, and cancelling it logs nothing.
2. The request is sent after the page has finished loading (the window `load` event, or straight away if loading has already finished), so it doesn't compete with the page's own files.
3. If the dashboard unmounts before then, the pending request and the load listener are cleaned up.
4. A failed or cancelled request is still ignored, with nothing shown to the visitor.
5. No other behaviour changes: the Facility Finder, its waiting message and its retry button stay as they are.

## Acceptance criteria

1. A scripted browser check, with the API base pointed at a local server that never responds, shows the `/health` request being made after the load event, cancelled at about 5 seconds, and no console errors within 60 seconds.
2. The same check, with the API base pointed at the real backend, shows no console errors. `/health` returns 200 if the backend is awake, or is cancelled at 5 seconds if it is still waking.
3. Lint and build pass.
4. After the change is live, PageSpeed Insights on mobile shows no "Browser errors were logged to the console" failure, including when the backend was asleep beforehand.
5. A backend left idle for at least 15 minutes is awake within about a minute of the dashboard opening, even though the browser cancelled the request at 5 seconds.

## Edge cases and failure modes

- **Cancelling before the request reaches Render:** on a slow connection the request might not have arrived within 5 seconds. The backend then isn't woken early, and the Finder still shows its own waiting message. Acceptable.
- **The Facility Finder's own requests:** these aren't changed. They're only sent when the Finder comes into view, so they don't happen during a PageSpeed run.
- **A domain that doesn't resolve:** logs `ERR_NAME_NOT_RESOLVED` immediately whatever we do. Only relevant to deliberate test builds, not production.

## Out of scope

- Adding a frontend unit test runner. This change has no logic worth a unit test; the scripted browser check covers it.
- The HSTS `preload` suggestion in the same report, which doesn't affect the score.
- Changing how the Facility Finder handles a sleeping backend.

## As built

- `frontend/src/config/wakeBackend.js` exports `wakeBackend(url, { timeoutMs = 5000 })`. It sends a `fetch` with an `AbortController` once `document.readyState` is `complete` (or on the `load` event), cancels it after `timeoutMs`, and returns a cleanup function. `Dashboard.jsx` calls it from a `useEffect`.
- The browser check is a CDP script run against `vite preview`, not part of the repo. Results:
  - Current code, never-responding server: the request was still pending after 60 seconds (fails the cancellation check).
  - New code, never-responding server: sent 0.56 s after the load event, cancelled 5.0 s later, no console errors in 60 s.
  - New code, real backend (asleep at the time): cancelled at 5.0 s, no console errors, and the Facility Finder then loaded all 10,483 facilities.

## Chunks

1. **Check first:** a scripted browser check against a never-responding server. Run it on the current code and confirm it fails: no cancellation, and an error once the request finally times out.
2. **Change:** move the ping into a small `wakeBackend` helper that waits for the load event and cancels after 5 seconds, and call it from the dashboard. Run the check until it passes, then check against the real backend.
3. **After merge:** run PageSpeed Insights on the live site, and the idle-backend check in acceptance criterion 5.
