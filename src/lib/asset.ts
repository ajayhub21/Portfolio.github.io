/** Resolve a file in /public against Vite's base path (GitHub Pages serves from a sub-path). */
export const asset = (path: string): string => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
