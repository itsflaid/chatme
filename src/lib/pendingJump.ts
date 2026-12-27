let pending: { roomId: string; messageId: string } | null = null

export function setPendingJump(roomId: string, messageId: string) {
  pending = { roomId, messageId }
}

export function peekPendingJump(roomId: string) {
  return pending?.roomId === roomId ? pending.messageId : null
}

export function clearPendingJump() {
  pending = null
}
