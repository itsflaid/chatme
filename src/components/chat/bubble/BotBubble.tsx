"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, memo } from "react"
import type { Message } from "@prisma/client"
import { FiBell, FiClock, FiCheck } from "react-icons/fi"
import Image from "next/image"

type Props = {
  message: Message
  sourceMessage?: Message | null
  onDone: (botMessageId: string, sourceMessageId: string) => void
  onSnooze: (botMessageId: string, sourceMessageId: string) => void
  isNew?: boolean
}

function truncate(text: string, max = 32) {
  return text.length > max ? text.slice(0, max) + "…" : text
}

const BotBubble = memo(function BotBubble({
  message,
  sourceMessage,
  onDone,
  onSnooze,
  isNew = false,
}: Props) {
  const [cardStatus, setCardStatus] = useState<"idle" | "done" | "snoozed">("idle")

  // Derive state langsung dari prop (paling clean & menghindari warning)
  const showCard = !message.isRemindDone && Boolean(message.sourceMessageId)

  const time = new Date(message.createdAt).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  })

  const reminderText = message.text || sourceMessage?.text || "Tidak ada teks pengingat"
  const cardId = `bot-card-${message.id}`

  // Efek shake hanya jalan kalau card masih ditampilkan
  useEffect(() => {
    if (!showCard) return

    const el = document.getElementById(cardId)
    if (!el) return

    let removeTimeout: ReturnType<typeof setTimeout>
    let interval: ReturnType<typeof setInterval>

    const shake = () => {
      el.classList.add("animate-shake")
      removeTimeout = setTimeout(() => el.classList.remove("animate-shake"), 600)
    }

    const jitter = Math.random() * 1000
    const startTimeout = setTimeout(() => {
      shake()
      interval = setInterval(shake, 5000)
    }, jitter)

    return () => {
      clearTimeout(startTimeout)
      clearTimeout(removeTimeout)
      clearInterval(interval)
    }
  }, [cardId, showCard])

  function handleDone() {
    setCardStatus("done")
    onDone(message.id, message.sourceMessageId!)
  }

  function handleSnooze() {
    setCardStatus("snoozed")
    onSnooze(message.id, message.sourceMessageId!)
  }

  return (
    <div
      className={`flex flex-col items-start gap-1 my-2${isNew ? " animate-bubble-bot" : ""}`}
    >
      <div className="flex items-end gap-2">
        <Image
          src="/bot.png"
          alt="Bot"
          width={32}
          height={32}
          className="neo-button rounded-lg flex-shrink-0 mb-1 bg-[var(--surface)]"
        />
        <div
          className="neo-card max-w-[240px] -rotate-[0.4deg] rounded-xl rounded-bl-sm px-4 py-2.5"
          style={{ background: "var(--surface2)" }}
        >
          <p className="flex items-start gap-1.5 text-sm leading-relaxed text-[var(--text)] line-clamp-2">
            <FiBell size={14} className="mt-0.5 flex-shrink-0 text-[var(--accent)]" />
            <span>Jangan lupa: {truncate(reminderText)}</span>
          </p>
        </div>
      </div>

      <p className="ml-10 text-[10px] tabular-nums text-[var(--text3)]">{time}</p>

      <AnimatePresence>
        {!showCard && cardStatus !== "idle" && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="ml-10 flex items-center gap-1 text-[11px] text-[var(--text3)]"
          >
            {cardStatus === "done" ? (
              <><FiCheck size={12} /> Sudah diingatkan</>
            ) : (
              <><FiClock size={12} /> Ditunda</>
            )}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCard && (
          <motion.div
            className="w-full flex justify-center my-2"
            initial={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <div
              id={cardId}
            className="neo-panel w-full max-w-[340px] rotate-1 rounded-2xl p-5"
            style={{
                background: "var(--surface)",
              }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="neo-button w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--accent)]">
                  <FiBell size={22} className="text-[var(--accent-ink)]" />
                </div>
                <p className="text-xs uppercase tracking-widest font-medium text-[var(--accent)]">
                  PENGINGAT
                </p>
              </div>

              <p className="text-[15px] leading-relaxed text-[var(--text)] mb-6">
                {reminderText}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={handleDone}
                  className="neo-button flex-1 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--accent-ink)]"
                >
                  Selesai
                </button>
                <button
                  onClick={handleSnooze}
                  className="neo-button flex-1 rounded-xl bg-[var(--surface2)] py-3 text-sm font-semibold text-[var(--text)]"
                >
                  Tunda
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

export default BotBubble