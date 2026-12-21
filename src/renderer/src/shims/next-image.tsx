import { forwardRef, type CSSProperties, type ImgHTMLAttributes } from 'react'

const boarduiPublicAssets = import.meta.glob<string>(
  '../../../../vendor/boardui/public/{ai-chat,avatars,brand,carousel}/**/*.{png,jpg,jpeg,webp,svg}',
  { eager: true, query: '?url', import: 'default' }
)

const assetLookup = new Map<string, string>()
for (const [key, url] of Object.entries(boarduiPublicAssets)) {
  const idx = key.indexOf('/public/')
  if (idx !== -1) {
    assetLookup.set(key.slice(idx + '/public'.length), url)
  }
}

export function resolveBoardUiAsset(src: string): string {
  if (!src) return src
  return assetLookup.get(src) ?? src
}

export type NextImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string | { src: string }
  alt: string
  width?: number | string
  height?: number | string
  fill?: boolean
  priority?: boolean
  quality?: number
  unoptimized?: boolean
  sizes?: string
}

const Image = forwardRef<HTMLImageElement, NextImageProps>(function NextImage(
  {
    src,
    alt,
    width,
    height,
    fill,
    priority: _priority,
    quality: _quality,
    unoptimized: _unoptimized,
    style,
    ...rest
  },
  ref
) {
  const rawSrc = typeof src === 'string' ? src : src.src
  const resolvedSrc = resolveBoardUiAsset(rawSrc)
  const fillStyle: CSSProperties | undefined = fill
    ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style }
    : style

  return (
    <img
      ref={ref}
      src={resolvedSrc}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      style={fillStyle}
      {...rest}
    />
  )
})

export default Image
