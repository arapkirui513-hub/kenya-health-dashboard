// Send one background request to wake the Render backend, which sleeps after
// 15 minutes idle. See docs/specs/health-ping-timeout.md.
//
// The request waits until the page has finished loading, so it doesn't compete
// with the page's own files, and is cancelled after `timeoutMs`. By then it has
// reached Render and started the wake-up. A cancelled request logs nothing to
// the console; one left hanging on a sleeping backend eventually logs
// net::ERR_TIMED_OUT, which PageSpeed Insights counts against Best Practices.
//
// Returns a cleanup function that removes the load listener and cancels the
// request if it is still pending.
export function wakeBackend(url, { timeoutMs = 5000 } = {}) {
  const controller = new AbortController()
  let timer

  function send() {
    timer = setTimeout(() => controller.abort(), timeoutMs)
    fetch(url, { signal: controller.signal, cache: "no-store" })
      .catch(() => {})
      .finally(() => clearTimeout(timer))
  }

  if (document.readyState === "complete") {
    send()
  } else {
    window.addEventListener("load", send, { once: true })
  }

  return () => {
    window.removeEventListener("load", send)
    clearTimeout(timer)
    controller.abort()
  }
}
