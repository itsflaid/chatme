export const MessageType = {
  TEXT: "TEXT",
  CHECKLIST: "CHECKLIST",
} as const

export type MessageType = (typeof MessageType)[keyof typeof MessageType]
