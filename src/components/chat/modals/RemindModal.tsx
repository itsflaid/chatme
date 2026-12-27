"use client"

import { useState } from "react"
import { FiBell, FiX } from "react-icons/fi"
import { trpc } from "@/lib/trpc"
import { BottomSheet } from "@/components/ui/BottomSheet"

function at(base: Date, hour: number, addDays = 0) {
  const date = new Date(base)
  date.setDate(date.getDate() + addDays)
  date.setHours(hour, 0, 0, 0)
  return date
}

function buildPresets(now: Date) {
  return [
    { label: "1 jam lagi", time: () => new Date(Date.now() + 60 * 60 * 1000) },
    ...(now < at(now, 19) ? [{ label: "Nanti malam · 19.00", time: () => at(now, 19) }] : []),
    { label: "Besok pagi · 06.00", time: () => at(now, 6, 1) },
  ]
}

function toLocalInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

type Props = {
  messageId: string
  messageText: string
  onClose: () => void
  onSave?: (remindAt: Date) => void
}

export default function RemindModal({ messageId, messageText, onClose, onSave }: Props) {
  const utils = trpc.useUtils()
  const [datetime, setDatetime] = useState("")
  const [loading, setLoading] = useState(false)

  const [presets] = useState(() => buildPresets(new Date()))
  const [minDatetime] = useState(() => toLocalInput(new Date()))
  const [error, setError] = useState<string | null>(null)

  async function handleSave(remindAt: Date) {
    if (remindAt.getTime() <= Date.now()) {
      setError("Waktunya sudah lewat, pilih waktu lain.")
      return
    }
    setLoading(true)

    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission()
    }

    if (onSave) {
      onSave(remindAt)
      setLoading(false)
      onClose()
      return
    }

    await utils.client.message.setReminder.mutate({ id: messageId, remindAt: remindAt.toISOString() })
    setLoading(false)
    onClose()
  }

  return (
    <BottomSheet onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FiBell size={16} className="text-[var(--accent)]" />
          <p className="font-semibold font-sora text-sm text-[var(--text)]">Set Pengingat</p>
        </div>
        <button onClick={onClose} className="text-[var(--text3)]">
          <FiX size={18} />
        </button>
      </div>

      <div
        className="rounded-xl px-4 py-3 mb-5 border text-sm text-[var(--text2)]"
        style={{ background: "var(--surface2)", borderColor: "var(--border2)" }}
      >
        {messageText.length > 60 ? messageText.slice(0, 60) + "..." : messageText}
      </div>

      <div className="mb-4 flex flex-col gap-2">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            disabled={loading}
            onClick={() => handleSave(preset.time())}
            className="neo-button w-full rounded-xl bg-[var(--surface2)] px-4 py-3 text-left text-sm font-semibold text-[var(--text)] disabled:opacity-50"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <label className="text-xs mb-1.5 block text-[var(--text3)]">Atau pilih waktu sendiri</label>
      <input
        type="datetime-local"
        className="w-full rounded-xl px-4 py-3 text-sm outline-none border mb-5 transition-colors bg-[var(--surface2)] text-[var(--text)]"
        style={{ borderColor: datetime ? "var(--accent)" : "var(--border2)" }}
        value={datetime}
        min={minDatetime}
        onChange={(e) => { setDatetime(e.target.value); setError(null) }}
      />

      {error && <p className="-mt-3 mb-4 text-sm font-medium text-[var(--coral)]">{error}</p>}

      <button
        onClick={() => handleSave(new Date(datetime))}
        disabled={!datetime || loading}
        className="w-full py-3 rounded-xl font-semibold text-sm font-sora transition-opacity bg-[var(--accent)] text-[var(--accent-ink)]"
        style={{ opacity: !datetime || loading ? 0.5 : 1 }}
      >
        {loading ? "Menyimpan..." : "Simpan Pengingat"}
      </button>
    </BottomSheet>
  )
}