export interface BagItem { key: string; title: string; detail: string; img?: string; page: string }

const KEY = 'jlca-bag'
const read = (): BagItem[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? (v as BagItem[]) : []
  } catch { return [] }
}
let items = read()
const listeners = new Set<() => void>()

export const bagItems = (): readonly BagItem[] => items
export const inBag = (key: string): boolean => items.some((i) => i.key === key)
export function onBag(fn: () => void): void { listeners.add(fn) }
export function toggleBag(item: BagItem): boolean {
  const had = inBag(item.key)
  items = had ? items.filter((i) => i.key !== item.key) : [...items, item]
  localStorage.setItem(KEY, JSON.stringify(items))
  for (const fn of listeners) fn()
  return !had
}
