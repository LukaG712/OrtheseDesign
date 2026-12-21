export function usePathname(): string {
  return '/'
}

export function useSearchParams(): URLSearchParams {
  return new URLSearchParams()
}

export function useRouter() {
  return {
    push: (_href: string) => undefined,
    replace: (_href: string) => undefined,
    back: () => undefined,
    forward: () => undefined,
    refresh: () => undefined,
    prefetch: (_href: string) => Promise.resolve()
  }
}
