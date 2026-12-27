"use client"

import { useSyncExternalStore } from "react"
import { FiAlertCircle } from "react-icons/fi"
import { getToast, subscribeToast } from "@/lib/toast"

export default function ErrorToaster() {
  const message = useSyncExternalStore(subscribeToast, getToast, () => null)
  if (!message) return null

  return (
    <div role="alert" className="pointer-events-none fixed left-3 right-3 top-20 z-[60] flex justify-center">
      <div className="neo-panel animate-toast-in-top flex w-full max-w-[400px] items-center gap-3 rounded-xl bg-[var(--surface2)] px-4 py-3 text-sm text-[var(--text)]">
        <FiAlertCircle size={16} className="flex-shrink-0 text-[var(--coral)]" />
        {message}
      </div>
    </div>
  )
}
