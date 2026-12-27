const MESSAGES: Record<string, string> = {
  "message.delete": "Gagal menghapus catatan. Coba lagi.",
  "message.togglePin": "Gagal mengubah pin. Coba lagi.",
  "message.toggleDone": "Gagal mengubah status. Coba lagi.",
  "message.setReminder": "Pengingat gagal disimpan. Coba lagi.",
  "message.send": "Checklist gagal dikirim. Coba lagi.",
}

export function mutationErrorMessage(key: readonly unknown[] | undefined, variables: unknown, error: unknown) {
  const path = Array.isArray(key?.[0]) ? key[0].join(".") : ""

  // kedua ini sudah punya tampilan error sendiri
  if (path === "message.update" || path === "room.togglePin") return null
  // catatan teks yang gagal masuk outbox dan ditandai di bubble-nya
  if (path === "message.send" && (variables as { type?: string })?.type !== "CHECKLIST") return null

  if (error instanceof Error && /fetch|network/i.test(error.message)) {
    return "Gagal terhubung. Cek koneksi internetmu."
  }
  return MESSAGES[path] ?? "Perubahan gagal disimpan. Coba lagi."
}
