import type {
  ApplicationCredentialsResponse,
  ApplicationRequest,
  ApplicationResponse,
  AuthorizationRequest,
  AuthorizedApplicationResponse,
  AuthorizedPlayerResponse,
  ChatRelayResponse,
  WebhookDeliveryResponse,
  WebhookKeyResponse,
  WebhookRequest,
  WebhookResponse,
} from '@/types/api/applications'
import type { Page, PaginationParams } from '@/types/pagination'
import { del, get, patch, post, postMultipart, put } from './client'
import { buildQuery } from './utils'

export function getApplication(id: string): Promise<ApplicationResponse> {
  return get<ApplicationResponse>(`/applications/${encodeURIComponent(id)}`)
}

export function authorizeApplication(req: AuthorizationRequest): Promise<{ code: string }> {
  return post<{ code: string }>('/oauth/authorizations', req)
}

export function getAuthorizedApplications(): Promise<AuthorizedApplicationResponse[]> {
  return get<AuthorizedApplicationResponse[]>('/oauth/authorizations')
}

export function revokeApplication(applicationId: string): Promise<void> {
  return del<void>(`/oauth/authorizations/${applicationId}`)
}

export function getMyApplications(): Promise<ApplicationResponse[]> {
  return get<ApplicationResponse[]>('/applications/me')
}

export function createApplication(req: ApplicationRequest): Promise<ApplicationCredentialsResponse> {
  return post<ApplicationCredentialsResponse>('/applications', req)
}

export function updateApplication(id: string, req: ApplicationRequest): Promise<ApplicationResponse> {
  return patch<ApplicationResponse>(`/applications/${id}`, req)
}

export function rotateApplicationSecret(id: string): Promise<ApplicationCredentialsResponse> {
  return post<ApplicationCredentialsResponse>(`/applications/${id}/secret`)
}

export function setApplicationActive(id: string, active: boolean): Promise<ApplicationResponse> {
  return patch<ApplicationResponse>(`/applications/${id}/active?active=${active}`)
}

export function uploadApplicationIcon(id: string, file: File): Promise<ApplicationResponse> {
  const form = new FormData()
  form.append('file', file)
  return postMultipart<ApplicationResponse>(`/applications/${id}/icon`, form)
}

export function removeApplicationIcon(id: string): Promise<ApplicationResponse> {
  return del<ApplicationResponse>(`/applications/${id}/icon`)
}

export function getApplicationPlayers(
  id: string,
  params: PaginationParams,
): Promise<Page<AuthorizedPlayerResponse>> {
  return get<Page<AuthorizedPlayerResponse>>(`/applications/${id}/authorizations${buildQuery(params)}`)
}

export function getWebhooks(id: string): Promise<WebhookResponse[]> {
  return get<WebhookResponse[]>(`/applications/${id}/webhooks`)
}

export function createWebhook(id: string, req: WebhookRequest): Promise<WebhookResponse> {
  return post<WebhookResponse>(`/applications/${id}/webhooks`, req)
}

export function updateWebhook(id: string, webhookId: string, req: WebhookRequest): Promise<WebhookResponse> {
  return put<WebhookResponse>(`/applications/${id}/webhooks/${webhookId}`, req)
}

export function setWebhookActive(id: string, webhookId: string, active: boolean): Promise<WebhookResponse> {
  return patch<WebhookResponse>(`/applications/${id}/webhooks/${webhookId}/active?active=${active}`)
}

export function deleteWebhook(id: string, webhookId: string): Promise<void> {
  return del<void>(`/applications/${id}/webhooks/${webhookId}`)
}

export function getWebhookDeliveries(id: string, webhookId: string): Promise<WebhookDeliveryResponse[]> {
  return get<WebhookDeliveryResponse[]>(`/applications/${id}/webhooks/${webhookId}/deliveries`)
}

export function getWebhookKey(): Promise<WebhookKeyResponse> {
  return get<WebhookKeyResponse>('/applications/webhook-key')
}

export function getChatRelays(channel: { clanId: string } | { campaignId: string }): Promise<ChatRelayResponse[]> {
  return get<ChatRelayResponse[]>(`/chat-relays${buildQuery(channel)}`)
}

export function deleteChatRelay(id: string): Promise<void> {
  return del<void>(`/chat-relays/${id}`)
}
