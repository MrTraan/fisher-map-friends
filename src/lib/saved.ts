// Small choices remembered between visits. The browser's storage can be unavailable (private
// window); a choice then lasts for this visit only.

export function load(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function forget(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // See above.
  }
}

export function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // See above.
  }
}
