export interface Mark { key: string; title: string; detail: string; img?: string; page: string; at?: number }

const KEY = 'jlca-bag'
const read = (): Mark[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? (v as Mark[]) : []
  } catch { return [] }
}
let items = read()
const listeners = new Set<() => void>()

export const marks = (): readonly Mark[] => items
export const isMarked = (key: string): boolean => items.some((i) => i.key === key)
export function onMarks(fn: () => void): void { listeners.add(fn) }
export function toggleMark(item: Mark): boolean {
  const had = isMarked(item.key)
  items = had ? items.filter((i) => i.key !== item.key) : [...items, item]
  localStorage.setItem(KEY, JSON.stringify(items))
  for (const fn of listeners) fn()
  return !had
}
