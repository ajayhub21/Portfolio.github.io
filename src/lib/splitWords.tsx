import { Children, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from 'react'

type Counter = { n: number }

/** Wrap each word of a string in a span carrying its position (`--i`), keeping the spaces as text. */
function splitString(text: string, counter: Counter, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = []
  text.split(/(\s+)/).forEach((part, idx) => {
    if (!part) return
    if (/^\s+$/.test(part)) {
      out.push(part)
      return
    }
    out.push(
      <span key={`${keyPrefix}-${idx}`} className="tw" style={{ '--i': counter.n++ } as CSSProperties}>
        {part}
      </span>,
    )
  })
  return out
}

function splitNodes(node: ReactNode, counter: Counter, keyPrefix: string): ReactNode {
  if (typeof node === 'string') return splitString(node, counter, keyPrefix)
  if (typeof node === 'number') return splitString(String(node), counter, keyPrefix)
  if (Array.isArray(node)) return node.map((child, i) => splitNodes(child, counter, `${keyPrefix}.${i}`))
  if (isValidElement(node)) {
    const el = node as ReactElement<{ children?: ReactNode }>
    if (el.props.children === undefined) return el
    // Keep the element (e.g. the muted second clause) and split the words inside it.
    return cloneElement(
      el,
      undefined,
      Children.toArray(el.props.children).map((child, i) => splitNodes(child, counter, `${keyPrefix}.${i}`)),
    )
  }
  return node
}

/**
 * Splits text into word spans for the staggered fade in/out driven by `[data-split]` and
 * `[data-inview]` (see useReveal and base.css). The words stay in DOM order with real spaces, so
 * the text reads and copies normally; without JS or with reduced motion it is plain static text.
 */
export function splitWords(children: ReactNode): { nodes: ReactNode; count: number } {
  const counter = { n: 0 }
  const nodes = splitNodes(children, counter, 'w')
  return { nodes, count: counter.n }
}
