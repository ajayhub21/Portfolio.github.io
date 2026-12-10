import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './Button.module.css'

type Variant = 'primary' | 'secondary' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

interface BaseProps {
  variant?: Variant
  size?: Size
  children: ReactNode
  className?: string
}

type LinkProps = BaseProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }
type NativeButtonProps = BaseProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined }

export type ButtonProps = LinkProps | NativeButtonProps

const cx = (...parts: Array<string | false | undefined>) => parts.filter(Boolean).join(' ')

/** Renders an <a> when given an href (navigation), otherwise a <button> (actions). */
export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonProps) {
  const classes = cx(styles.button, styles[variant], styles[size], className)

  if (typeof rest.href === 'string') {
    const { href, ...anchorProps } = rest as LinkProps
    const external = /^https?:\/\//.test(href)
    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...anchorProps}
      >
        {children}
      </a>
    )
  }

  const { type = 'button', ...buttonProps } = rest as NativeButtonProps
  return (
    <button type={type} className={classes} {...buttonProps}>
      {children}
    </button>
  )
}
