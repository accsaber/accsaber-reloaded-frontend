import type { ItemTypeKey } from '@/types/api/items'
import type { Tab } from '@/types/display'

export interface InventorySlot extends Tab {
  types: ItemTypeKey[]
  icon: string
  wide?: boolean
}

export const ALL_SLOT = 'all'

export const INVENTORY_SLOTS: InventorySlot[] = [
  { key: ALL_SLOT, label: 'All', types: [], icon: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
  { key: 'shape', label: 'Shape', types: ['profile_border_shape'], icon: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z' },
  { key: 'color', label: 'Color', types: ['profile_border_color'], icon: 'M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z' },
  { key: 'title', label: 'Title', types: ['title'], icon: 'M5 5h14M12 5v14', wide: true },
  { key: 'thumbnail', label: 'Thumbnail', types: ['profile_thumbnail_background'], icon: 'M3 7h18v10H3zM7 12h6' },
  { key: 'theme', label: 'Theme', types: ['theme'], icon: 'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5' },
  { key: 'badge', label: 'Badges', types: ['badge'], icon: 'M12 3l7 3v5c0 4.5-3 8-7 10c-4-2-7-5.5-7-10V6z' },
  { key: 'crate', label: 'Crates', types: ['crate'], icon: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8' },
]

export const LOOK_TYPES: ReadonlySet<ItemTypeKey> = new Set([
  'profile_border_shape',
  'profile_border_color',
  'title',
  'profile_thumbnail_background',
])

export function slotForType(typeKey: ItemTypeKey): string {
  return INVENTORY_SLOTS.find((s) => s.types.includes(typeKey))?.key ?? ALL_SLOT
}
