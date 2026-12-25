"use client"

import { useState } from "react"
import { signOut } from "next-auth/react"
import { trpc } from "@/lib/trpc"
import { cleanupClientSession } from "@/lib/clientSession"

export function useLogout() {
  const utils = trpc.useUtils()
  const [loggingOut, setLoggingOut] = useState(false)

  async function logout() {
    if (loggingOut) return
    if (!navigator.onLine) {
      window.alert("Kamu sedang offline. Sambungkan internet dulu untuk logout.")
      return
    }
    setLoggingOut(true)
    try {
      await cleanupClientSession((endpoint) => utils.client.push.unsubscribe.mutate({ endpoint }))
      await signOut({ callbackUrl: "/login" })
    } finally {
      setLoggingOut(false)
    }
  }

  return { logout, loggingOut }
}
