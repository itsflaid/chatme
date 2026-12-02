const ALLOWED_PUSH_HOSTS = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
  "push.apple.com",
]

const ALLOWED_PUSH_HOST_SUFFIXES = [
  ".notify.windows.com",
  ".serviceworker.google.com",
]

export function isAllowedPushEndpoint(endpoint: string): boolean {
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return false
  }

  if (url.protocol !== "https:") return false
  if (url.username || url.password) return false
  if (url.port && url.port !== "443") return false

  const host = url.hostname.toLowerCase()
  return (
    ALLOWED_PUSH_HOSTS.includes(host) ||
    ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  )
}
