import { lazy, type ComponentType } from 'react'

const KEY = 'reloaded' // when the page last reloaded itself
const AGAIN = 60_000 // not twice in this many milliseconds, or a file that is really missing would do it forever

/** Reloads the page, unless that would not help. Whether it did. */
function reload(): boolean {
  if (!navigator.onLine) return false
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < AGAIN) return false
    sessionStorage.setItem(KEY, `${Date.now()}`)
  } catch {
    return false // without the browser's storage there is no telling that it already did
  }
  window.location.reload()
  return true
}

/**
 * A part of the app that is loaded when first needed. A deploy replaces the site's files, so a
 * page opened before one can't load its other parts any more: it reloads itself instead.
 */
export const lazyPart = <P>(load: () => Promise<ComponentType<P>>) =>
  lazy(async () => {
    try {
      return { default: await load() }
    } catch (error) {
      if (reload()) return new Promise<never>(() => {}) // nothing to show until it has
      throw error
    }
  })
