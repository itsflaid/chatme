const PREFIX = "chatme:draft:"

export function readDraft(roomId: string) {
  try {
    return localStorage.getItem(PREFIX + roomId) ?? ""
  } catch {
    return ""
  }
}

export function saveDraft(roomId: string, text: string) {
  try {
    if (text) localStorage.setItem(PREFIX + roomId, text)
    else localStorage.removeItem(PREFIX + roomId)
  } catch {}
}

export function clearDrafts() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {}
}
