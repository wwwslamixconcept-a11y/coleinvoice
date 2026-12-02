import { brandName } from '../lib/brand'

type BrandLogoProps = {
  markOnly?: boolean
  className?: string
  decorative?: boolean
}

/** One shared brand component used by the navbar, footer, auth screens and install prompt. */
export default function BrandLogo({
  markOnly = false,
  className = '',
  decorative = false,
}: BrandLogoProps) {
  return (
    <img
      src={markOnly ? '/brand/mark.svg' : '/brand/logo.svg'}
      alt={decorative ? '' : brandName}
      aria-hidden={decorative ? true : undefined}
      className={`block h-auto max-w-full object-contain ${className}`}
      width={markOnly ? 256 : 1000}
      height={256}
      decoding="async"
      draggable={false}
    />
  )
}
