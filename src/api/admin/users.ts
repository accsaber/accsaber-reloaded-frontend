import type { CountryOverrideRequest } from '@/types/api/admin'
import type { PlayCoachingResponse } from '@/types/api/plays'
import { get, patch } from '../client'
import { buildQuery } from '../utils'

export function setUserBanned(userId: string, banned: boolean): Promise<void> {
  return patch<void>(`/admin/users/${userId}/ban${buildQuery({ banned })}`)
}

export function setCountryOverride(userId: string, country: string | null): Promise<void> {
  const req: CountryOverrideRequest = { country }
  return patch<void>(`/admin/users/${userId}/country`, req)
}

export function getPlayCoaching(userId: string, endedAt: string): Promise<PlayCoachingResponse> {
  return get<PlayCoachingResponse>(`/admin/users/${userId}/plays/${encodeURIComponent(endedAt)}/coaching`)
}
