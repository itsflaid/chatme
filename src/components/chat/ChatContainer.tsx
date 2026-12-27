"use client"

import { useState, useMemo, useCallback, useRef, useEffect } from "react"
import { FiChevronUp, FiChevronDown, FiX } from "react-icons/fi"
import ChatMessages from "./ChatMessages"
import ChatHeader from "./ChatHeader"
import ChatInput from "./ChatInput"
import SnoozeModal from "./modals/SnoozeModal"
import UndoToast from "./UndoToast"
import ClearMessagesModal from "./modals/ClearMessagesModal"
import { MessageActionsProvider, useMessageActions } from "@/hooks/useMessageActions"
import { useMarkRemindedAndDone, useClearMessages, useClearBotMessages } from "@/hooks/useMessages"
import { MessageType } from "@/lib/messageType"
import type { ChatMessage } from "@/types/chat"
import { peekPendingJump, clearPendingJump } from "@/lib/pendingJump"

type Props = {
  room: { id: string; name: string; icon: string; description: string | null }
  messages: ChatMessage[]
  loading: boolean
  loadingMore: boolean
  hasMore: boolean
  onLoadMore: () => void
}

function ChatContainerInner({ room, messages, loading, loadingMore, hasMore, onLoadMore }: Props) {
  const roomId = room.id
  const { markReminded, setReminder, removeFromView, restoreToView, commitDelete, togglePin, deleteAsync } = useMessageActions()
  const markRemindedAndDone = useMarkRemindedAndDone(roomId)
  const clearMessages = useClearMessages(roomId)
  const clearBotMessages = useClearBotMessages(roomId)

  const [snoozeBotId, setSnoozeBotId] = useState<string | null>(null)
  const [snoozeSourceId, setSnoozeSourceId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [matchOffset, setMatchOffset] = useState(0)
  const [undoMessageId, setUndoMessageId] = useState<string | null>(null)
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const [jumpId, setJumpId] = useState(() => peekPendingJump(roomId))
  const pendingDeleteRef = useRef<ChatMessage | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const reminders = useMemo(
    () => messages.filter((m) => !m.isBot && m.remindAt && !m.isRemindDone),
    [messages]
  )

  const matchedMessages = useMemo(
    () =>
      searchQuery.trim()
        ? messages.filter((m) => !m.isBot && m.text.toLowerCase().includes(searchQuery.toLowerCase()))
        : [],
    [messages, searchQuery]
  )

  const searching = searchQuery.trim().length > 0

  useEffect(() => {
    if (searching && hasMore) onLoadMore()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching, hasMore, messages.length])

  // catatan lama bisa belum termuat, jadi terus ambil halaman sebelumnya sampai ketemu
  useEffect(() => {
    if (!jumpId || loading) return
    // layout merender chat dua kali (desktop & HP), jadi cari di dalam milik sendiri
    const target = rootRef.current?.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(jumpId)}"]`)

    if (!target) {
      if (hasMore) onLoadMore()
      return
    }

    // jalan setelah auto-scroll ke bawah saat room baru dibuka
    const timer = setTimeout(() => {
      target.scrollIntoView({ behavior: "smooth", block: "center" })
      target.animate(
        [{ outline: "3px solid var(--text)" }, { outline: "3px solid var(--text)", offset: 0.7 }, { outline: "3px solid transparent" }],
        { duration: 1600 }
      )
      clearPendingJump()
      setJumpId(null)
    }, 250)
    return () => clearTimeout(timer)
  }, [jumpId, loading, hasMore, messages, onLoadMore])

  const activeIndex = Math.max(0, matchedMessages.length - 1 - matchOffset)

  function handleSearch(query: string) {
    setSearchQuery(query)
    setMatchOffset(0)
  }

  const handleBotDone = useCallback((botMessageId: string, sourceMessageId: string) => {
    markRemindedAndDone.mutate({ id: sourceMessageId })
    markReminded.mutate({ id: botMessageId })
  }, [markRemindedAndDone, markReminded])

  const handleBotSnooze = useCallback((botMessageId: string, sourceMessageId: string) => {
    setSnoozeBotId(botMessageId)
    setSnoozeSourceId(sourceMessageId)
  }, [])

  async function handleSnoozeSelect(minutes: number) {
    if (!snoozeBotId || !snoozeSourceId) return
    const newRemindAt = new Date(Date.now() + minutes * 60 * 1000)
    setReminder.mutate({ id: snoozeSourceId, remindAt: newRemindAt.toISOString() })
    markReminded.mutate({ id: snoozeBotId })
    setSnoozeBotId(null)
    setSnoozeSourceId(null)
  }

  function handleReminderDone(messageId: string) {
    markRemindedAndDone.mutate({ id: messageId })
  }

  async function handleClear() {
    await clearMessages.mutateAsync({ roomId })
  }

  async function handleClearBots() {
    await clearBotMessages.mutateAsync({ roomId })
  }

  // Klik hapus -> pesan langsung hilang dari chat (optimistic). Kalau
  // masih ada delete lain yg lagi nunggu di undo-window, itu difinalisasi
  // duluan (dihapus permanen) sebelum yg baru mulai — cuma ada 1 slot
  // undo aktif dalam satu waktu.
  function handleDeleteMessage(message: ChatMessage) {
    if (pendingDeleteRef.current) {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
      commitDelete(pendingDeleteRef.current.id)
    }

    removeFromView(message.id)
    pendingDeleteRef.current = message
    setUndoMessageId(message.id)

    undoTimerRef.current = setTimeout(() => {
      commitDelete(message.id)
      pendingDeleteRef.current = null
      setUndoMessageId(null)
      undoTimerRef.current = null
    }, 5000)
  }

  function handleUndo() {
    if (!pendingDeleteRef.current) return
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current)
      undoTimerRef.current = null
    }
    restoreToView(pendingDeleteRef.current)
    pendingDeleteRef.current = null
    setUndoMessageId(null)
  }

  function handleEnterSelection(messageId: string) {
    setSelectionMode(true)
    setSelectedIds(new Set([messageId]))
  }

  function handleToggleSelect(messageId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(messageId)) next.delete(messageId)
      else next.add(messageId)
      return next
    })
  }

  function handleCancelSelection() {
    setSelectionMode(false)
    setSelectedIds(new Set())
  }

  function handleBulkPin() {
    const selected = messages.filter((m) => selectedIds.has(m.id))
    if (selected.length === 0) return
    const allPinned = selected.every((m) => m.isPinned)
    const nextPinned = !allPinned
    selected.forEach((m) => togglePin.mutate({ id: m.id, isPinned: nextPinned }))
    handleCancelSelection()
  }

  async function handleBulkDeleteConfirm() {
    const ids = Array.from(selectedIds)
    await Promise.all(ids.map((id) => deleteAsync(id)))
    ids.forEach((id) => removeFromView(id))
    handleCancelSelection()
  }

  function handleBulkCopy() {
    const texts = messages
      .filter((m) => selectedIds.has(m.id))
      .map((m) => `- ${m.text}`)
    navigator.clipboard.writeText(texts.join("\n"))
    // sengaja gak panggil handleCancelSelection() — bulk copy gak nge-exit mode seleksi
  }

  // Kalau user pindah room/nutup chat pas masih ada delete yg nunggu di
  // undo-window, langsung finalisasi (hapus permanen) — jangan biarin
  // ke-cancel gitu aja, soalnya pesannya udah kelanjur ilang dari cache.
  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
      if (pendingDeleteRef.current) commitDelete(pendingDeleteRef.current.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={rootRef} className="flex flex-col flex-1 min-h-0">
      <ChatHeader
        roomId={roomId}
        name={room.name}
        icon={room.icon}
        description={room.description}
        messageCount={messages.filter((m) => !m.isBot && m.type !== MessageType.CHECKLIST).length}
        reminders={reminders}
        messages={messages}
        onReminderDone={handleReminderDone}
        onJump={setJumpId}
        onClear={handleClear}
        onClearBots={handleClearBots}
        searchQuery={searchQuery}
        onSearch={handleSearch}
        selectionMode={selectionMode}
        selectedCount={selectedIds.size}
        onCancelSelection={handleCancelSelection}
        onBulkPin={handleBulkPin}
        onBulkDeleteRequest={() => setShowBulkDeleteConfirm(true)}
        onBulkCopy={handleBulkCopy}
      />

      {searchQuery.trim() && !selectionMode && (
        <div
          className="flex items-center justify-between px-4 py-2 border-b text-xs"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <span style={{ color: "var(--text3)" }}>
            {matchedMessages.length > 0
              ? `${activeIndex + 1} dari ${matchedMessages.length} hasil`
              : "Tidak ada hasil"}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMatchOffset((offset) => Math.min(matchedMessages.length - 1, offset + 1))}
              disabled={activeIndex === 0 || matchedMessages.length === 0}
              className="p-1 rounded-lg transition-opacity disabled:opacity-30 hover:bg-[var(--surface2)]"
              style={{ color: "var(--text2)" }}
            >
              <FiChevronUp size={16} />
            </button>
            <button
              onClick={() => setMatchOffset((offset) => Math.max(0, offset - 1))}
              disabled={activeIndex === matchedMessages.length - 1 || matchedMessages.length === 0}
              className="p-1 rounded-lg transition-opacity disabled:opacity-30 hover:bg-[var(--surface2)]"
              style={{ color: "var(--text2)" }}
            >
              <FiChevronDown size={16} />
            </button>
            <button
              onClick={() => {
                setSearchQuery("")
                setMatchOffset(0)
              }}
              className="p-1 rounded-lg hover:bg-[var(--surface2)] ml-1"
              style={{ color: "var(--text3)" }}
            >
              <FiX size={14} />
            </button>
          </div>
        </div>
      )}

      <ChatMessages
        messages={messages}
        isLoading={loading}
        loadingMore={loadingMore}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        onBotDone={handleBotDone}
        onBotSnooze={handleBotSnooze}
        onDeleteMessage={handleDeleteMessage}
        roomId={roomId}
        searchQuery={searchQuery}
        activeMatchId={matchedMessages[activeIndex]?.id ?? null}
        selectionMode={selectionMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onEnterSelection={handleEnterSelection}
      />

      <ChatInput
        key={roomId}
        roomId={roomId}
      />

      {undoMessageId && (
        <UndoToast
          key={undoMessageId}
          message="Catatan telah dihapus"
          onUndo={handleUndo}
        />
      )}

      {snoozeBotId && (
        <SnoozeModal
          onSelect={handleSnoozeSelect}
          onClose={() => {
            setSnoozeBotId(null)
            setSnoozeSourceId(null)
          }}
        />
      )}

      {showBulkDeleteConfirm && (
        <ClearMessagesModal
          title={`Hapus ${selectedIds.size} Catatan`}
          description="Catatan yang dipilih akan dihapus permanen dan tidak bisa dikembalikan. Lanjutkan?"
          confirmLabel="Hapus"
          onConfirm={handleBulkDeleteConfirm}
          onClose={() => setShowBulkDeleteConfirm(false)}
        />
      )}
    </div>
  )
}

export default function ChatContainer(props: Props) {
  return (
    <MessageActionsProvider roomId={props.room.id}>
      <ChatContainerInner {...props} />
    </MessageActionsProvider>
  )
}