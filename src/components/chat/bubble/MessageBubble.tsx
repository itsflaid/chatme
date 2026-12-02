"use client"

import { useEffect, useState, memo } from "react"
import type { Message } from "@prisma/client"
import { IoCheckmarkDone } from "react-icons/io5"
import { FiBell, FiBookmark, FiCheck, FiClock, FiX, FiAlertCircle } from "react-icons/fi"
import { parseFormattedText } from "@/lib/messageFormat"

type Props = {
  message: Message
  isNew?: boolean
  sendFailed?: boolean
  searchQuery?: string
  isSelected?: boolean
  onClick?: () => void
  onContextMenu?: (e: React.MouseEvent) => void
  onTouchStart?: (e: React.TouchEvent) => void
  onTouchEnd?: (e: React.TouchEvent) => void
  onTouchMove?: (e: React.TouchEvent) => void
}

const MessageBubble = memo(function MessageBubble({
  message,
  isNew = false,
  sendFailed = false,
  searchQuery = "",
  isSelected = false,
  onClick,
  onContextMenu,
  onTouchStart,
  onTouchEnd,
  onTouchMove,
}: Props) {
  const [isReminderDue, setIsReminderDue] = useState(false)

  const time = new Date(message.createdAt).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  })
  const editedTime = message.editedAt
    ? new Date(message.editedAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null
  const hasActiveReminder = Boolean(message.remindAt && !message.isRemindDone)

  useEffect(() => {
    let timer: number | undefined

    function updateReminderStatus() {
      if (!message.remindAt || message.isRemindDone) {
        setIsReminderDue(false)
        return
      }

      const delay = new Date(message.remindAt).getTime() - Date.now()
      if (delay <= 0) {
        setIsReminderDue(true)
        return
      }

      setIsReminderDue(false)
      timer = window.setTimeout(
        updateReminderStatus,
        Math.min(delay, 2_147_483_647)
      )
    }

    timer = window.setTimeout(updateReminderStatus, 0)

    return () => window.clearTimeout(timer)
  }, [message.isRemindDone, message.remindAt])

  return (
    <div
      className={`flex flex-col items-end${isNew ? " animate-bubble-user" : ""}`}
    >
      <div
        onClick={onClick}
        onContextMenu={onContextMenu}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchMove={onTouchMove}
        className={`neo-card relative max-w-[82%] rotate-[0.4deg] rounded-xl rounded-br-sm px-4 py-2.5 transition-colors ${
          isSelected ? "bg-[var(--sage)]" : "bg-[var(--accent)]"
        }`}
        style={{ opacity: isNew ? 0.6 : message.taskStatus !== "PENDING" ? 0.78 : 1 }}
      >
        {(message.isPinned || hasActiveReminder || message.taskStatus !== "PENDING") && (
          <div className="absolute -right-2 -top-2 flex items-center gap-1">
            {message.isPinned && (
              <div className="flex h-6 w-6 -rotate-6 items-center justify-center rounded-md border-2 border-[var(--neo-line)] bg-[var(--bg)] shadow-[2px_2px_0_var(--neo-shadow)]">
                <FiBookmark size={11} className="text-[var(--accent)]" />
              </div>
            )}

            {hasActiveReminder && (
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-md border-2 border-[var(--neo-line)] shadow-[2px_2px_0_var(--neo-shadow)] ${
                  isReminderDue
                    ? "rotate-6 bg-[var(--coral)] text-[var(--text)] opacity-100"
                    : "bg-[var(--surface)] text-[var(--text)] opacity-60"
                }`}
                title={isReminderDue ? "Waktunya mengingatkan" : "Reminder dijadwalkan"}
              >
                <FiBell size={12} strokeWidth={2.5} />
              </div>
            )}

            {message.taskStatus === "DONE" && (
              <div className="flex h-6 w-6 rotate-6 items-center justify-center rounded-md border-2 border-[var(--neo-line)] bg-[var(--success)] text-[var(--text)] shadow-[2px_2px_0_var(--neo-shadow)]">
                <FiCheck size={13} strokeWidth={3} />
              </div>
            )}
            {message.taskStatus === "NOT_DONE" && (
              <div className="flex h-6 w-6 rotate-6 items-center justify-center rounded-md border-2 border-[var(--neo-line)] bg-[var(--coral)] text-[var(--text)] shadow-[2px_2px_0_var(--neo-shadow)]">
                <FiX size={13} strokeWidth={3} />
              </div>
            )}
          </div>
        )}

        {isSelected && (
          <div
            className="absolute -left-2 -top-2 flex h-6 w-6 -rotate-6 items-center justify-center rounded-full border-2 border-[var(--neo-line)] shadow-[2px_2px_0_var(--neo-shadow)]"
            style={{ background: "var(--sage)" }}
          >
            <FiCheck size={13} strokeWidth={3} className="text-[var(--text)]" />
          </div>
        )}

        <div className={`text-sm leading-relaxed select-none space-y-1 ${isSelected ? "text-[var(--text)]" : "text-[var(--accent-ink)]"}`}>
          {parseFormattedText(message.text, searchQuery)}
        </div>

        {hasActiveReminder && message.remindAt && (
          <span className={`mt-1.5 block text-[10px] font-semibold opacity-70 ${isSelected ? "text-[var(--text)]" : "text-[var(--accent-ink)]"}`}>
            Ingatkan{" "}
            {new Date(message.remindAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}
      </div>

      <div className="mt-1 flex items-center gap-1 pr-1">
        {editedTime && (
          <span className="text-[10px] text-[var(--text3)]">
            Diedit {editedTime}
          </span>
        )}
        <span className="text-[10px] tabular-nums text-[var(--text3)]">
          {time}
        </span>
        {isNew ? (
          sendFailed ? (
            <FiAlertCircle size={12} className="text-[var(--coral)]" />
          ) : (
            <FiClock size={12} className="text-[var(--text3)]" />
          )
        ) : (
          <IoCheckmarkDone
            size={16}
            className={`transition-all ${
              message.taskStatus === "DONE" ? "text-[var(--success)]" :
              message.taskStatus === "NOT_DONE" ? "text-[var(--coral)]" :
              "text-[var(--text3)]"
            }`}
          />
        )}
      </div>
    </div>
  )
})

export default MessageBubble