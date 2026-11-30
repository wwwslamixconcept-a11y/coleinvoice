import { brandName } from '../lib/brand'

type BrandLogoProps = { markOnly?: boolean; className?: string; decorative?: boolean }

/** Shared, self-contained SVG lockup; no remote fonts or image services. */
export default function BrandLogo({ markOnly = false, className = '', decorative = false }: BrandLogoProps) {
  return <img src={markOnly ? '/brand/mark.svg' : '/brand/logo.svg'} alt={decorative ? '' : brandName} className={`block h-auto max-w-full object-contain ${className}`} width={markOnly ? 256 : 998} height={markOnly ? 256 : 250} />
}
