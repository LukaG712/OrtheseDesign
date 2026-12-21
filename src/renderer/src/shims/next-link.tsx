import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from 'react'

export type NextLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string | { pathname?: string }
  prefetch?: boolean
  scroll?: boolean
  replace?: boolean
  shallow?: boolean
  children?: ReactNode
}

const Link = forwardRef<HTMLAnchorElement, NextLinkProps>(function NextLink(
  { href, prefetch: _prefetch, scroll: _scroll, replace: _replace, shallow: _shallow, onClick, children, ...rest },
  ref
) {
  const resolvedHref = typeof href === 'string' ? href : (href?.pathname ?? '#')
  return (
    <a
      ref={ref}
      href={resolvedHref}
      onClick={(event) => {
        if (resolvedHref.startsWith('/')) {
          event.preventDefault()
        }
        onClick?.(event)
      }}
      {...rest}
    >
      {children}
    </a>
  )
})

export default Link
