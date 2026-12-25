type PagedMessage = { id: string; tempId?: string; createdAt: Date | string }

export type MessagePage<T> = { messages: T[]; hasMore: boolean }

const time = (message: PagedMessage) => new Date(message.createdAt).getTime()

export function redistributePages<T extends PagedMessage>(
  pages: MessagePage<T>[],
  updated: T[]
): MessagePage<T>[] {
  if (pages.length === 0) return [{ messages: updated, hasMore: false }]

  const pageOf = new Map<string, number>()
  pages.forEach((page, index) => page.messages.forEach((m) => pageOf.set(m.id, index)))

  const buckets: T[][] = pages.map(() => [])
  for (const message of updated) {
    let index = pageOf.get(message.id) ?? (message.tempId ? pageOf.get(message.tempId) : undefined)
    if (index === undefined) {
      const found = pages.findIndex(
        (page) => page.messages.length > 0 && time(page.messages[0]) <= time(message)
      )
      index = found === -1 ? pages.length - 1 : found
    }
    buckets[index].push(message)
  }

  return pages.map((page, index) => ({
    ...page,
    messages: buckets[index].sort((a, b) => time(a) - time(b)),
  }))
}

export function nextCursor<T extends PagedMessage>(pages: MessagePage<T>[]) {
  if (!pages[pages.length - 1]?.hasMore) return undefined
  for (let i = pages.length - 1; i >= 0; i--) {
    const oldest = pages[i].messages.find((m) => !m.id.startsWith("temp-"))
    if (oldest) return oldest.id
  }
  return undefined
}
