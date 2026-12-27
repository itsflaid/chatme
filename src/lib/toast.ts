let message: string | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function emit(next: string | null) {
  message = next
  listeners.forEach((listener) => listener())
}

export function showErrorToast(text: string) {
  clearTimeout(timer)
  emit(text)
  timer = setTimeout(() => emit(null), 4000)
}

export function subscribeToast(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getToast = () => message
