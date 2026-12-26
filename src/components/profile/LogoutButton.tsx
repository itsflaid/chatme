"use client"

import { FiLogOut } from "react-icons/fi"
import { useLogout } from "@/hooks/useLogout"

export default function LogoutButton() {
  const { logout, loggingOut } = useLogout()

  return (
    <button
      type="button"
      onClick={logout}
      disabled={loggingOut}
      className="neo-button flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--coral)] px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
    >
      <FiLogOut size={16} />
      {loggingOut ? "Keluar..." : "Logout"}
    </button>
  )
}
