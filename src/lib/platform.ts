/** Platform-specific modifier label for keyboard shortcuts (⌘ on Apple devices, Ctrl elsewhere). */
export const isApple = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)

export const modKeyLabel = isApple ? '⌘' : 'Ctrl'
