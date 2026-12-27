"use client"

import { FiX, FiBookmark, FiCheck } from "react-icons/fi"
import type { Message } from "@prisma/client"
import { useQueryClient } from "@tanstack/react-query"
import { getRoomsKey } from "@/hooks/useMessages"
import { trpc } from "@/lib/trpc"
import { BottomSheet } from "@/components/ui/BottomSheet"
import { showErrorToast } from "@/lib/toast"

type Props = {
  messages: Message[]
  onClose: () => void
  onJump: (messageId: string) => void
}

export default function PinnedMessagesModal({ messages, onClose, onJump }: Props) {
  const queryClient = useQueryClient()
  const pinned = messages.filter(m => m.isPinned && !m.isBot)

  const utils = trpc.useUtils()
  const roomsKey = getRoomsKey()

  async function handleUnpin(messageId: string) {
    try {
      await utils.client.message.togglePin.mutate({ id: messageId, isPinned: false })
    } catch {
      showErrorToast("Gagal melepas pin. Coba lagi.")
    }
    refreshAfterChange()
  }

  async function handleDone(messageId: string) {
    try {
      await utils.client.message.toggleDone.mutate({ id: messageId, status: "DONE" })
      await utils.client.message.togglePin.mutate({ id: messageId, isPinned: false })
    } catch {
      showErrorToast("Gagal menandai selesai. Coba lagi.")
    }
    refreshAfterChange()
  }

  function refreshAfterChange() {
    utils.message.invalidate()
    queryClient.invalidateQueries({ queryKey: roomsKey })
  }

  return (
    <BottomSheet onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FiBookmark size={15} className="text-[var(--accent)]" />
          <p className="font-semibold font-sora text-sm text-[var(--text)]">
            Catatan Dipin
          </p>
        </div>
        <button onClick={onClose} className="text-[var(--text3)]">
          <FiX size={18} />
        </button>
      </div>

      {pinned.length === 0 ? (
        <p className="text-sm text-center py-8 text-[var(--text3)]">
          Belum ada catatan yang dipin
        </p>
      ) : (
        <div className="flex flex-col gap-3 max-h-80 overflow-y-auto">
          {pinned.map((msg) => (
            <div
              key={msg.id}
              className="neo-card flex items-start gap-3 rounded-xl p-3"
              style={{ background: "var(--surface2)", borderColor: "var(--border2)" }}
            >
              <button type="button" onClick={() => onJump(msg.id)} className="flex-1 min-w-0 text-left">
                <p className="text-sm text-[var(--text)] leading-relaxed">{msg.text}</p>
                <p className="text-[11px] mt-1 text-[var(--text3)]">
                  {new Date(msg.createdAt).toLocaleDateString("id-ID", {
                    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
                  })}
                </p>
              </button>

              <div className="flex flex-col gap-1.5 flex-shrink-0">
                <button
                  onClick={() => handleDone(msg.id)}
                  className="neo-button w-7 h-7 rounded-lg flex items-center justify-center transition-opacity hover:opacity-80"
                  style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                  title="Tandai selesai"
                >
                  <FiCheck size={13} />
                </button>
                <button
                  onClick={() => handleUnpin(msg.id)}
                  className="neo-button w-7 h-7 rounded-lg flex items-center justify-center transition-opacity hover:opacity-80"
                  style={{ background: "var(--surface3)", color: "var(--text2)" }}
                  title="Unpin"
                >
                  <FiBookmark size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </BottomSheet>
  )
}