"use client"

import { useEffect, useRef } from "react"

// Satu entri history dipakai bersama semua modal yang terbuka, supaya tombol Back
// menutup modal paling atas dan gak langsung keluar dari room.
const MARK = "chatmeModal"
const stack: { close: () => void }[] = []
let ignorePop = false
let skipBack = false
let listening = false

const hasMark = () => Boolean(window.history.state?.[MARK])

function pushMark() {
  if (stack.length > 0 && !hasMark()) {
    window.history.pushState({ ...window.history.state, [MARK]: true }, "")
  }
}

function handlePop() {
  if (ignorePop) {
    ignorePop = false
    pushMark()
    return
  }
  stack.at(-1)?.close()
  setTimeout(pushMark, 0)
}

/** Panggil sebelum menutup modal yang langsung pindah halaman pakai router.replace. */
export function skipModalBack() {
  skipBack = true
}

export function useCloseOnBack(onClose: () => void) {
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!listening) {
      window.addEventListener("popstate", handlePop)
      listening = true
    }
    const entry = { close: () => closeRef.current() }
    stack.push(entry)
    pushMark()

    return () => {
      stack.splice(stack.indexOf(entry), 1)
      // ditunda: modal lain bisa langsung menggantikan di render yang sama
      setTimeout(() => {
        const skip = skipBack
        skipBack = false
        if (skip || stack.length > 0 || ignorePop || !hasMark()) return
        ignorePop = true
        window.history.back()
      }, 0)
    }
  }, [])
}
