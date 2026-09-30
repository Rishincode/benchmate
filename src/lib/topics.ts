/** Splits pasted syllabus text into topic names: one per line, or comma-separated. */
export function splitTopics(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•·]|\d+[.)]|[a-z][.)])\s*/i, '').trim())
    .filter(Boolean)
  const parts = lines.length === 1 ? lines[0].split(/\s*[,;]\s*/) : lines
  return [...new Set(parts.map((p) => p.trim()).filter((p) => p.length > 1))]
}
