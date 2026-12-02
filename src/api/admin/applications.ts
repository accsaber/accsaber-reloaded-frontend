import type {
  AdminApplicationParams,
  AdminApplicationResponse,
  ApplicationResponse,
  AuthorizedPlayerResponse,
  StaffScope,
  WebhookDeliveryResponse,
  WebhookResponse,
} from '@/types/api/applications'
import type { Page, PaginationParams } from '@/types/pagination'
import { del, get, patch, put } from '../client'
import { buildQuery } from '../utils'

const BASE = '/admin/applications'

export function getAdminApplications(params: AdminApplicationParams): Promise<Page<AdminApplicationResponse>> {
  return get<Page<AdminApplicationResponse>>(`${BASE}${buildQuery(params)}`)
}

export function getAdminApplication(id: string): Promise<AdminApplicationResponse> {
  return get<AdminApplicationResponse>(`${BASE}/${id}`)
}

export function setApplicationScopes(id: string, scopes: StaffScope[]): Promise<ApplicationResponse> {
  return put<ApplicationResponse>(`${BASE}/${id}/scopes`, { scopes })
}

export function setApplicationSuspended(id: string, active: boolean, reason?: string): Promise<ApplicationResponse> {
  return patch<ApplicationResponse>(`${BASE}/${id}/active${buildQuery({ active, reason })}`)
}

export function getAdminWebhooks(id: string): Promise<WebhookResponse[]> {
  return get<WebhookResponse[]>(`${BASE}/${id}/webhooks`)
}

export function getAdminWebhookDeliveries(id: string, webhookId: string): Promise<WebhookDeliveryResponse[]> {
  return get<WebhookDeliveryResponse[]>(`${BASE}/${id}/webhooks/${webhookId}/deliveries`)
}

export function deleteAdminWebhook(id: string, webhookId: string): Promise<void> {
  return del<void>(`${BASE}/${id}/webhooks/${webhookId}`)
}

export function getAdminAuthorizations(id: string, params: PaginationParams): Promise<Page<AuthorizedPlayerResponse>> {
  return get<Page<AuthorizedPlayerResponse>>(`${BASE}/${id}/authorizations${buildQuery(params)}`)
}
