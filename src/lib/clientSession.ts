import type { QueryClient } from "@tanstack/react-query"
import { queryClient, idbPersister } from "./queryClient"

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
  try {
    await unsubscribeOnServer(subscription.endpoint)
  } finally {
    await subscription.unsubscribe()
  }
}

async function clearLocalData(client: QueryClient) {
  client.clear()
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
  await withTimeout(removePushSubscription(unsubscribeOnServer))
  await withTimeout(clearLocalData(queryClient))
}
