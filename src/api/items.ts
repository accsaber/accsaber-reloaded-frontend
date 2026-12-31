import type {
  DisintegrateEntryRequest,
  DisintegrationResponse,
  EquipItemRequest,
  EquippedItemsResponse,
  EssenceBalance,
  InventoryEntry,
  InventoryListParams,
  ItemHolderListParams,
  ItemHolderResponse,
  ItemListParams,
  ItemModifierResponse,
  ItemResponse,
  ItemTypeResponse,
  UnusualEffectGroupsResponse,
  UnusualEffectResponse,
  UserItemListParams,
  UserItemResponse,
} from '@/types/api/items'
import type { MilestoneRewardResponse } from '@/types/api/milestones'
import type { Page } from '@/types/pagination'
import { get, getFile, post, type DownloadedFile } from './client'
import { buildQuery } from './utils'

export function getItemTypes(): Promise<ItemTypeResponse[]> {
  return get<ItemTypeResponse[]>('/item-types')
}

export function getItemModifiers(): Promise<ItemModifierResponse[]> {
  return get<ItemModifierResponse[]>('/item-modifiers')
}

export function getUnusualEffects(): Promise<UnusualEffectResponse[]> {
  return get<UnusualEffectResponse[]>('/unusual-effects')
}

export function getUnusualEffectGroups(): Promise<UnusualEffectGroupsResponse> {
  return get<UnusualEffectGroupsResponse>('/unusual-effects/grouped')
}

export function getItems(params?: ItemListParams): Promise<ItemResponse[]> {
  return get<ItemResponse[]>(`/items${buildQuery(params)}`)
}

export function getItem(id: string): Promise<ItemResponse> {
  return get<ItemResponse>(`/items/${id}`)
}

export function getItemHolders(
  itemId: string,
  params?: ItemHolderListParams,
): Promise<Page<ItemHolderResponse>> {
  return get<Page<ItemHolderResponse>>(`/items/${itemId}/holders${buildQuery(params)}`)
}

export function getUserItems(
  userId: string,
  params?: UserItemListParams,
): Promise<UserItemResponse[]> {
  return get<UserItemResponse[]>(`/users/${userId}/items${buildQuery(params)}`)
}

export function getUserEquippedItems(userId: string): Promise<EquippedItemsResponse> {
  return get<EquippedItemsResponse>(`/users/${userId}/items/equipped`)
}

export function getUserInventory(
  userId: string,
  params: InventoryListParams & { includeUnowned: boolean },
): Promise<Page<InventoryEntry>>
export function getUserInventory(userId: string, params?: InventoryListParams): Promise<Page<UserItemResponse>>
export function getUserInventory(
  userId: string,
  params?: InventoryListParams & { includeUnowned?: boolean },
): Promise<Page<InventoryEntry>> {
  return get<Page<InventoryEntry>>(`/users/${userId}/inventory${buildQuery(params)}`)
}

export function getUserInventoryCrates(userId: string): Promise<ItemResponse[]> {
  return get<ItemResponse[]>(`/users/${userId}/inventory/crates`)
}

export function equipItem(req: EquipItemRequest): Promise<void> {
  return post<void>('/users/me/items/equip', req)
}

export function disintegrateItems(
  entries: DisintegrateEntryRequest[],
): Promise<DisintegrationResponse> {
  return post<DisintegrationResponse>('/users/me/items/disintegrate', { entries })
}

export function redeemCode(code: string): Promise<MilestoneRewardResponse[]> {
  return post<MilestoneRewardResponse[]>('/users/me/items/redeem', { code })
}

export function downloadUserItemFile(linkId: string): Promise<DownloadedFile> {
  return getFile(`/users/me/items/${linkId}/download`)
}

export function getEssenceBalance(userId: string): Promise<EssenceBalance> {
  return get<EssenceBalance>(`/users/${userId}/essence`)
}
