/**
 * Copy text to the clipboard. Tries the async Clipboard API first, then falls back to a hidden
 * textarea + execCommand('copy'), which still works in browsers that block or lack the API
 * (some in-app browsers, older iOS Safari, non-focused documents).
 */
export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall through to the legacy path
    }
  }
  return legacyCopy(text)
}

function legacyCopy(text: string): boolean {
  const active = document.activeElement as HTMLElement | null
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  // Off-screen but selectable; 16px avoids iOS zooming in on focus.
  area.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;font-size:16px'
  document.body.appendChild(area)
  area.focus()
  area.select()
  area.setSelectionRange(0, text.length)
  let ok: boolean
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  active?.focus?.({ preventScroll: true })
  return ok
}
