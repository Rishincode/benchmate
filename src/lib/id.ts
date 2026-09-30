/** Short random id. Works outside secure contexts (unlike crypto.randomUUID). */
export function uid(): string {
  const bytes = new Uint8Array(9)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('')
}

export const nowISO = () => new Date().toISOString()
