import type { QueryClient } from "@tanstack/react-query"
import { queryClient, idbPersister } from "./queryClient"
import { clearDrafts } from "./draft"

const STEP_TIMEOUT_MS = 4000

function withTimeout(task: Promise<unknown>) {
  return Promise.race([
    task.catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, STEP_TIMEOUT_MS)),
  ])
}

async function removePushSubscription(unsubscribeOnServer: (endpoint: string) => Promise<unknown>) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return
  const registration = await navigator.serviceWorker.getRegistration()
  const subscription = await registration?.pushManager.getSubscription()
  if (!subscription) return
  await withTimeout(subscription.unsubscribe())
  await withTimeout(unsubscribeOnServer(subscription.endpoint))
}

async function clearLocalData(client: QueryClient) {
  client.clear()
  clearDrafts()
  await idbPersister.removeClient()
  if (!("caches" in window)) return
  const names = await caches.keys()
  await Promise.all(
    names.filter((name) => !name.includes("precache")).map((name) => caches.delete(name))
  )
}

export async function cleanupClientSession(
  unsubscribeOnServer: (endpoint: string) => Promise<unknown>
) {
  await removePushSubscription(unsubscribeOnServer).catch(() => {})
  await withTimeout(clearLocalData(queryClient))
}
