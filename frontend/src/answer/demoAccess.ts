import { useSyncExternalStore } from 'react'

let code = ''
const listeners = new Set<() => void>()
export const getDemoCode = () => code
export function setDemoCode(value: string) {
  code = value.trim()
  listeners.forEach(fn => fn())
}
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
export const useDemoCode = () => useSyncExternalStore(subscribe, getDemoCode, getDemoCode)
