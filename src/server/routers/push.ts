import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { router, protectedProcedure, strictRateLimitedProcedure } from "../trpc"
import { isAllowedPushEndpoint } from "@/lib/pushEndpoint"

export const pushRouter = router({
  //simpan/update subscription push
  subscribe: strictRateLimitedProcedure
    .input(z.object({
      subscription: z.object({
        endpoint: z.string().max(2048).refine(isAllowedPushEndpoint, "Endpoint push tidak valid"),
        keys: z.object({
          p256dh: z.string().min(1).max(255),
          auth: z.string().min(1).max(255),
        }),
      }),
    }))
    .mutation(async ({ ctx, input }) => {
      const { endpoint } = input.subscription
      const existing = await ctx.prisma.pushSubscription.findUnique({
        where: { endpoint },
        select: { userId: true },
      })
      if (existing && existing.userId !== ctx.userId) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      return ctx.prisma.pushSubscription.upsert({
        where: { endpoint },
        create: {
          endpoint,
          p256dh: input.subscription.keys.p256dh,
          auth: input.subscription.keys.auth,
          userId: ctx.userId,
        },
        update: {
          p256dh: input.subscription.keys.p256dh,
          auth: input.subscription.keys.auth,
        },
      })
    }),

  //hapus subscription push
  unsubscribe: protectedProcedure
    .input(z.object({ endpoint: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.pushSubscription.deleteMany({
        where: { endpoint: input.endpoint, userId: ctx.userId },
      })
      return { success: true }
    }),
})
