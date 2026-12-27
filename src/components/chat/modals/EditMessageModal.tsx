"use client"

import { useCallback, useState } from "react"
import { FiEdit2, FiX } from "react-icons/fi"
import { BottomSheet } from "@/components/ui/BottomSheet"

type Props = {
  initialText: string
  onSave: (text: string) => Promise<void>
  onClose: () => void
}

export default function EditMessageModal({ initialText, onSave, onClose }: Props) {
  const [text, setText] = useState(initialText)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // autoFocus bawaan browser menaruh cursor di awal teks
  const focusAtEnd = useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
    el.scrollTop = el.scrollHeight
  }, [])

  async function handleSave() {
    const trimmed = text.trim()
    if (!trimmed || trimmed === initialText) return
    setLoading(true)
    setError(null)
    try {
      await onSave(trimmed)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan perubahan")
    } finally {
      setLoading(false)
    }
  }

  return (
    <BottomSheet onClose={onClose}>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FiEdit2 size={16} className="text-[var(--accent)]" />
          <h2 className="font-sora text-base font-bold">Edit Catatan</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="neo-button flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface2)]"
          aria-label="Tutup"
        >
          <FiX size={16} />
        </button>
      </div>

      <textarea
        ref={focusAtEnd}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") handleSave()
        }}
        rows={5}
        maxLength={10000}
        className="neo-input w-full resize-none rounded-xl bg-[var(--surface2)] px-4 py-3 text-sm outline-none"
      />

      {error && (
        <p className="mt-2 text-sm font-medium text-[var(--coral)]">{error}</p>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={!text.trim() || text.trim() === initialText || loading}
        className="neo-button mt-4 w-full rounded-xl bg-[var(--accent)] py-3 text-sm font-bold text-[var(--accent-ink)] disabled:opacity-45"
      >
        {loading ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </BottomSheet>
  )
}