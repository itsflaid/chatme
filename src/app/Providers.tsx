"use client"

import { useEffect, useState } from "react"
import { httpBatchLink } from "@trpc/client"
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client"
import { queryClient, idbPersister } from "@/lib/queryClient"
import { trpc } from "@/lib/trpc"
import { initBroadcastListener } from "@/lib/broadcastSync"
import OutboxProcessor from "@/components/system/OutboxProcessor"
import ErrorToaster from "@/components/system/ErrorToaster"
import superjson from 'superjson';


export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const cleanup = initBroadcastListener()
    return cleanup
  }, [])

const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: "/api/trpc",
          transformer: superjson,
        }),
      ],
    })
  )

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister: idbPersister,
            maxAge: 24 * 60 * 60_000,
            dehydrateOptions: {
              // ── Persistence filter ─────────────────────────────────────────
            // `room.*` queries are persisted for sidebar/offline access.
            // `message.list` (infinite query for chat content) is intentionally
            // EXCLUDED: infinite queries have edge cases with the async storage
            // persister (page params, cursor tracking), and unbounded IndexedDB
            // growth on long chat histories. If re-enabling, test carefully for
            // memory/storage leaks — see update.md §D2.
            shouldDehydrateQuery: (query) => {
                if (query.queryKey[0] === "outbox") return true
                const key = query.queryKey[0]
                if (!Array.isArray(key)) return false
                if (key[0] === "room") return true
                if (key[0] === "message" && key[1] !== "list") return true
                return false
              },
            },
          }}
        >
          <OutboxProcessor />
          <ErrorToaster />
          {children}
        </PersistQueryClientProvider>
    </trpc.Provider>
  )
}
