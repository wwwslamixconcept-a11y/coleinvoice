export const TEMPLATES = [
  {
    id: 'classic',
    name: 'Classic Blue',
    description: 'A clean, familiar invoice with a clear hierarchy.',
    color: '#204ED8',
    premium: false,
    category: 'Simple',
    layout: 'classic',
  },
  {
    id: 'blue',
    name: 'Ocean',
    description: 'A crisp horizontal header with a cool blue finish.',
    color: '#087EAD',
    premium: false,
    category: 'Simple',
    layout: 'ocean',
  },
  {
    id: 'green',
    name: 'Modern Green',
    description: 'Soft information panels and a compact modern summary.',
    color: '#167D57',
    premium: false,
    category: 'Classic',
    layout: 'modern',
  },
  {
    id: 'gold',
    name: 'Signature',
    description: 'An editorial layout with a signature accent rail and layered details.',
    color: '#A77B24',
    premium: true,
    category: 'Professional',
    layout: 'aurora',
  },
  {
    id: 'prism',
    name: 'Prism',
    description: 'A bold geometric composition with diagonal colour fields.',
    color: '#0F9F78',
    premium: true,
    category: 'Creative',
    layout: 'prism',
  },
  {
    id: 'dark',
    name: 'Midnight',
    description: 'A dark executive header, high contrast and a strong totals panel.',
    color: '#173D58',
    premium: true,
    category: 'Professional',
    layout: 'midnight',
  },
  {
    id: 'minimal',
    name: 'Blueprint',
    description: 'Fine linework, disciplined spacing and a precise editorial grid.',
    color: '#263F7C',
    premium: true,
    category: 'Classic',
    layout: 'blueprint',
  },
  {
    id: 'corporate',
    name: 'Corporate',
    description: 'A polished business layout with a logo lockup and structured data grid.',
    color: '#2864D8',
    premium: true,
    category: 'Professional',
    layout: 'corporate',
  },
] as const

export type TemplateId = (typeof TEMPLATES)[number]['id']
export type TemplateLayout = (typeof TEMPLATES)[number]['layout']
export type TemplateCategory = 'Simple' | 'Classic' | 'Professional' | 'Creative'

export function templateFor(id?: string) {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0]
}
