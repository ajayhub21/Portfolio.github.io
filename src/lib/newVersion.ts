/**
 * Whether the site has been updated since this page was opened. Each release renames its script files,
 * so an open page may ask for one that no longer exists; loading the page again then puts it right.
 */
export async function hasNewVersion(): Promise<boolean> {
  const current = document.querySelector('script[type="module"][src]')?.getAttribute('src')
  if (!current) return false
  try {
    const response = await fetch(window.location.pathname, { cache: 'no-store' })
    return response.ok && !(await response.text()).includes(current)
  } catch {
    // Offline: reloading would only make things worse.
    return false
  }
}
