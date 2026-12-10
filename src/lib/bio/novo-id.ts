declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    __bioEventId?: string;
  }
}

/** `event_id` de um evento da bio: o Pixel manda no navegador e a CAPI repete. */
export function novoId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
