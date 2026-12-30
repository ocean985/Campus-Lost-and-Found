import {
  Backpack, BookOpen, Gem, GlassWater, IdCard, Key, Package, Shirt, Smartphone, Umbrella,
  type LucideIcon,
} from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  electronics: Smartphone,
  keys: Key,
  clothing: Shirt,
  bags: Backpack,
  'id / cards': IdCard,
  books: BookOpen,
  'water bottle': GlassWater,
  umbrella: Umbrella,
  jewelry: Gem,
}

// Category text is free-form in the backend, so match case-insensitively and fall back to a box.
export default function CategoryIcon({ category, size = 22 }: { category: string; size?: number }) {
  // Own keys only: words every object inherits (like "constructor") must fall back to the box too.
  const key = category.toLowerCase()
  const Icon = Object.prototype.hasOwnProperty.call(ICONS, key) ? ICONS[key] : Package
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}
