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
    setLoggingOut(true)
    await cleanupClientSession((endpoint) => utils.client.push.unsubscribe.mutate({ endpoint }))
    await signOut({ callbackUrl: "/login" })
  }

  return { logout, loggingOut }
}
