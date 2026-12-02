<script setup lang="ts">
import IconButton from '@/components/common/IconButton.vue'
import ApplicationMark from '@/components/domain/ApplicationMark.vue'
import ChatAttachments from '@/components/domain/ChatAttachments.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import { onImageError, pickAvatarFallback, pickAvatarUrl } from '@/utils/media'
import { messageTimeMillis, type UseChatReturn } from '@/composables/useChat'
import { useAuthStore } from '@/stores/auth'
import type { ChatEvent, ChatMessageResponse } from '@/types/api/chat'
import { formatRelativeDate } from '@/utils/formatters'
import { computed, nextTick, onMounted, ref, watch } from 'vue'

export interface ChatNotice {
  id: string
  at: number
}

type ChatEntry =
  | { kind: 'message'; key: string; message: ChatMessageResponse }
  | { kind: 'event'; key: string; message: ChatMessageResponse; count: number }
  | { kind: 'notice'; key: string; notice: ChatNotice }

const MAX_LIVE_MESSAGES = 300

const props = withDefaults(
  defineProps<{
    chat: UseChatReturn
    title: string
    placeholder: string
    emptyText: string
    floating?: boolean
    readonly?: boolean
    closable?: boolean
    notices?: ChatNotice[]
    collapseEvents?: ChatEvent[]
    feed?: boolean
    authorColor?: (userId: string) => string
  }>(),
  { notices: () => [], collapseEvents: () => [] },
)

const emit = defineEmits<{ typing: []; 'typing-stop': []; close: [] }>()

const auth = useAuthStore()

const open = ref(!props.floating)
const draft = ref('')
const seenIds = ref(new Set<string>())
const scroller = ref<HTMLDivElement | null>(null)

const messages = computed(() => props.chat.messages.value)

const unread = computed(() => {
  if (open.value) return 0
  let n = 0
  for (const m of messages.value) if (!seenIds.value.has(m.id)) n += 1
  return n
})

function markSeen() {
  const list = messages.value
  if (list.length === 0) return
  const next = new Set(seenIds.value)
  let changed = false
  for (const m of list) {
    if (!next.has(m.id)) {
      next.add(m.id)
      changed = true
    }
  }
  if (changed) seenIds.value = next
}

function isSelf(m: ChatMessageResponse): boolean {
  return !!auth.userId && !m.senderName && m.author?.id === auth.userId
}

function nameOf(m: ChatMessageResponse): string {
  return m.senderName ?? m.author?.name ?? m.application?.name ?? ''
}

function avatarOf(m: ChatMessageResponse): string {
  return m.senderName ? (m.senderAvatarUrl ?? '') : pickAvatarUrl(m.author)
}

function avatarFallbackOf(m: ChatMessageResponse): string | null {
  return m.senderName ? null : pickAvatarFallback(m.author)
}

function timeAt(ms: number): string {
  return ms ? formatRelativeDate(new Date(ms).toISOString()) : 'just now'
}

function displayTime(m: ChatMessageResponse): string {
  return timeAt(messageTimeMillis(m.createdAt))
}

function isoTime(m: ChatMessageResponse): string {
  const ms = messageTimeMillis(m.createdAt)
  return ms ? new Date(ms).toISOString() : ''
}

function colorOf(m: ChatMessageResponse): string | undefined {
  return m.author && !m.senderName ? props.authorColor?.(m.author.id) : undefined
}

function sameRun(a: ChatMessageResponse, b: ChatMessageResponse): boolean {
  return !!a.event && a.event === b.event && props.collapseEvents.includes(a.event) && a.war?.id === b.war?.id
}

const entries = computed<ChatEntry[]>(() => {
  const timeline: { at: number; entry: ChatEntry }[] = []
  for (const m of messages.value) {
    const at = messageTimeMillis(m.createdAt)
    const last = timeline[timeline.length - 1]?.entry
    if (m.event && last?.kind === 'event' && sameRun(last.message, m)) {
      timeline[timeline.length - 1] = {
        at,
        entry: { kind: 'event', key: last.key, message: m, count: last.count + 1 },
      }
    } else if (m.event) {
      timeline.push({ at, entry: { kind: 'event', key: m.id, message: m, count: 1 } })
    } else {
      timeline.push({ at, entry: { kind: 'message', key: m.id, message: m } })
    }
  }
  for (const notice of props.notices) {
    const index = timeline.findIndex((t) => t.at > notice.at)
    const item = { at: notice.at, entry: { kind: 'notice', key: notice.id, notice } as ChatEntry }
    if (index === -1) timeline.push(item)
    else timeline.splice(index, 0, item)
  }
  return timeline.map((t) => t.entry)
})

function scrollToBottom() {
  const el = scroller.value
  if (el) el.scrollTop = el.scrollHeight
}

function nearBottom(): boolean {
  const el = scroller.value
  if (!el) return true
  return el.scrollHeight - el.scrollTop - el.clientHeight < 80
}

async function toggle() {
  open.value = !open.value
  if (!open.value) return
  void props.chat.loadHistory()
  await nextTick()
  scrollToBottom()
  markSeen()
}

function close() {
  if (props.floating) void toggle()
  else emit('close')
}

const TOP_THRESHOLD = 64

async function loadMoreAtTop() {
  const el = scroller.value
  if (!el) return
  const prevHeight = el.scrollHeight
  const prevTop = el.scrollTop
  await props.chat.loadOlder()
  await nextTick()
  el.scrollTop = prevTop + (el.scrollHeight - prevHeight)
}

function onScroll() {
  const el = scroller.value
  if (!el) return
  if (el.scrollTop <= TOP_THRESHOLD && props.chat.hasMore.value && !props.chat.loadingMore.value) {
    void loadMoreAtTop()
  }
}

async function onSend() {
  const ok = await props.chat.send(draft.value)
  if (!ok) return
  draft.value = ''
  emit('typing-stop')
  await nextTick()
  scrollToBottom()
  markSeen()
}

watch(
  () => entries.value.length,
  async () => {
    if (!open.value) return
    const stick = nearBottom()
    if (stick) props.chat.trim(MAX_LIVE_MESSAGES)
    await nextTick()
    if (stick) scrollToBottom()
    markSeen()
  },
)

onMounted(scrollToBottom)

if (!props.floating) void props.chat.loadHistory()
</script>

<template>
  <section
    class="chat-panel"
    :class="{ 'chat-panel--open': open, 'chat-panel--floating': floating, 'chat-panel--feed': feed }"
    :aria-label="title"
  >
    <button
      v-if="floating"
      type="button"
      class="chat-panel__toggle"
      :aria-expanded="open"
      :aria-label="title"
      @click="toggle"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
      <span>Chat</span>
      <span
        v-if="unread > 0"
        :key="unread"
        class="chat-panel__badge"
        :aria-label="`${unread} unread ${unread === 1 ? 'message' : 'messages'}`"
        >{{ unread > 99 ? '99+' : unread }}</span
      >
    </button>

    <div v-if="open" class="chat-panel__panel">
      <header class="chat-panel__head">
        <slot name="title"><h2 class="card-title">{{ title }}</h2></slot>
        <slot name="actions" />
        <IconButton v-if="floating || closable" label="Close chat" @click="close">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </IconButton>
      </header>

      <div
        ref="scroller"
        class="chat-panel__log"
        role="log"
        aria-live="polite"
        @scroll.passive="onScroll"
      >
        <template v-if="chat.loading.value && messages.length === 0">
          <div class="chat-panel__spacer" aria-hidden="true" />
          <SkeletonLoader v-for="i in 3" :key="i" class="chat-panel__ghost" height="52px" :width="`${50 + i * 10}%`" />
        </template>

        <div v-if="messages.length > 0" class="chat-panel__spacer" aria-hidden="true" />

        <div v-if="chat.loadingMore.value" class="chat-panel__loading-more" aria-live="polite">
          <span class="chat-panel__spinner" aria-hidden="true" />
          Loading earlier messages…
        </div>

        <p
          v-if="!chat.loading.value && messages.length === 0"
          class="chat-panel__state"
        >
          {{ emptyText }}
        </p>

        <template v-for="entry in entries" :key="entry.key">
        <div v-if="entry.kind === 'event'" class="chat-panel__line">
          <slot name="event" :message="entry.message" :count="entry.count" />
          <time v-if="feed" class="chat-panel__line-time" :datetime="isoTime(entry.message)">
            {{ displayTime(entry.message) }}
          </time>
        </div>
        <div v-else-if="entry.kind === 'notice'" class="chat-panel__line">
          <slot name="notice" :notice="entry.notice" />
          <time v-if="feed" class="chat-panel__line-time">{{ timeAt(entry.notice.at) }}</time>
        </div>
        <article
          v-else
          class="chat-panel__msg"
          :class="{ 'chat-panel__msg--self': isSelf(entry.message) }"
          :style="colorOf(entry.message) ? { '--author-color': colorOf(entry.message) } : undefined"
        >
          <span class="chat-panel__avatar" aria-hidden="true">
            <img
              v-if="avatarOf(entry.message)"
              :src="avatarOf(entry.message)"
              :alt="nameOf(entry.message)"
              loading="lazy"
              @error="onImageError(avatarFallbackOf(entry.message))($event)"
            />
            <span v-else class="chat-panel__avatar-initial">{{ nameOf(entry.message).charAt(0) }}</span>
          </span>
          <div class="chat-panel__bubble">
            <div class="chat-panel__meta">
              <span class="chat-panel__author">{{ nameOf(entry.message) }}</span>
              <span v-if="entry.message.application" class="chat-panel__app">
                <ApplicationMark :id="entry.message.application.id" :icon-url="entry.message.application.iconUrl" />{{ entry.message.application.name }}
              </span>
              <span v-if="entry.message.rankingTeam" class="chat-panel__role" title="Ranking Team" aria-label="Ranking Team">RT</span>
              <time class="chat-panel__time" :datetime="isoTime(entry.message)">
                {{ displayTime(entry.message) }}
              </time>
            </div>
            <p v-if="entry.message.content" class="chat-panel__text">{{ entry.message.content }}</p>
            <ChatAttachments v-if="entry.message.attachments?.length" :attachments="entry.message.attachments" />
          </div>
        </article>
        </template>
      </div>

      <div v-if="!readonly || chat.error.value" class="chat-panel__composer">
        <p v-if="chat.error.value" class="chat-panel__error" role="alert">
          {{ chat.error.value }}
        </p>
        <p v-if="chat.contentError.value" class="chat-panel__error" role="alert">
          {{ chat.contentError.value }}
        </p>
        <div v-if="!readonly" class="chat-panel__input-row">
          <textarea
            v-model="draft"
            class="chat-panel__input"
            rows="1"
            :placeholder="placeholder"
            aria-label="Message"
            :aria-invalid="!!chat.contentError.value"
            @focus="emit('typing')"
            @input="emit('typing')"
            @blur="emit('typing-stop')"
            @keydown.enter.exact.prevent="onSend"
          />
          <button
            type="button"
            class="chat-panel__send pressable"
            aria-label="Send message"
            :disabled="chat.sending.value || draft.trim().length === 0"
            @click="onSend"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.chat-panel {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.chat-panel--floating {
  position: absolute;
  right: var(--space-md);
  bottom: var(--space-md);
  z-index: 6;
  align-items: flex-end;
  gap: var(--space-sm);
  width: auto;
  pointer-events: none;
}

.chat-panel__toggle {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  height: var(--control-h);
  padding: 0 var(--space-md);
  font-size: var(--text-body);
  color: var(--text-primary);
  background: var(--bg-surface);
  border: 1px solid var(--bg-overlay);
  border-radius: var(--radius-btn);
  cursor: pointer;
  pointer-events: auto;
  transition:
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out);
}

.chat-panel__toggle:hover {
  color: var(--text-primary);
  border-color: var(--text-tertiary);
}

.chat-panel--open .chat-panel__toggle {
  display: none;
}

.chat-panel__badge {
  position: absolute;
  top: -7px;
  right: -7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--bg-base);
  background: var(--page-accent, var(--accent));
  border: 2px solid var(--bg-base);
  border-radius: var(--radius-pill);
  transform-origin: center;
  animation: chat-badge-pop var(--dur-fast) var(--ease-out);
}

@keyframes chat-badge-pop {
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .chat-panel__badge {
    animation: none;
  }
}

.chat-panel__panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: var(--chat-panel-height, min(620px, 70vh));
  background: var(--bg-surface);
  border: var(--chat-panel-border, 1px solid var(--bg-overlay));
  border-radius: var(--chat-panel-radius, var(--radius-modal));
  overflow: hidden;
  pointer-events: auto;
}

.chat-panel--floating .chat-panel__panel {
  animation: settle-in var(--dur-enter) var(--ease-out) backwards;
  width: min(340px, calc(100vw - var(--space-lg)));
  height: min(460px, 60vh);
}

.chat-panel__line {
  align-self: center;
  max-width: 100%;
  font-size: var(--text-caption);
  line-height: 1.6;
  text-align: center;
  color: var(--text-tertiary);
}

.chat-panel--feed .chat-panel__log {
  gap: 0;
}

.chat-panel--feed .chat-panel__line {
  --chat-line-justify: flex-start;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
  align-self: stretch;
  padding: var(--space-xs) 0;
  text-align: left;
  color: var(--text-secondary);
}

.chat-panel--feed .chat-panel__line > :first-child {
  min-width: 0;
}

.chat-panel--feed .chat-panel__line + .chat-panel__line {
  border-top: 1px solid var(--bg-overlay);
}

.chat-panel__line-time {
  flex-shrink: 0;
  color: var(--text-tertiary);
  white-space: nowrap;
}

.chat-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-md) var(--chat-panel-inset, var(--space-md)) 0;
}

.chat-panel__log {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md) var(--chat-panel-inset, var(--space-md));
  scrollbar-width: thin;
  scrollbar-color: var(--bg-overlay) transparent;
}

.chat-panel__log::-webkit-scrollbar {
  width: 5px;
}

.chat-panel__log::-webkit-scrollbar-thumb {
  background: var(--bg-overlay);
  border-radius: var(--radius-btn);
}

.chat-panel__ghost {
  flex-shrink: 0;
}

.chat-panel__ghost:nth-of-type(even) {
  align-self: flex-end;
}

.chat-panel__spacer {
  flex: 1 0 0;
}

.chat-panel__state {
  margin: auto;
  font-family: var(--font-sans);
  font-size: var(--text-caption);
  color: var(--text-tertiary);
  text-align: center;
  line-height: 1.5;
}

.chat-panel__loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  padding: 2px 0 var(--space-xs);
  font-family: var(--font-sans);
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--text-tertiary);
}

.chat-panel__spinner {
  width: 12px;
  height: 12px;
  border: 2px solid var(--bg-overlay);
  border-top-color: var(--page-accent, var(--accent));
  border-radius: 50%;
  animation: spin var(--dur-spin) linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .chat-panel__spinner {
    animation: none;
  }
}

.chat-panel__msg {
  display: flex;
  gap: var(--space-sm);
  align-items: flex-start;
  align-self: flex-start;
  max-width: 85%;
  animation: settle-in var(--dur-enter) var(--ease-out) backwards;
}

.chat-panel__msg--self {
  flex-direction: row-reverse;
  align-self: flex-end;
}

.chat-panel__avatar {
  box-sizing: border-box;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-avatar);
  border: 2px solid var(--author-color, var(--bg-overlay));
  overflow: hidden;
  background: var(--bg-elevated);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.chat-panel__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.chat-panel__avatar-initial {
  font-family: var(--font-sans);
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
}

.chat-panel__bubble {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-sm) var(--space-md);
  background: var(--bg-elevated);
  border-radius: var(--radius-card);
}

.chat-panel__msg--self .chat-panel__bubble {
  background: var(--bg-overlay);
}

.chat-panel__meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
}

.chat-panel__author {
  font-family: var(--font-sans);
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--author-color, var(--text-primary));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-panel__role,
.chat-panel__app {
  flex-shrink: 0;
  margin-right: auto;
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--role-ranking);
}

.chat-panel__app {
  --mark-size: 14px;
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-weight: 400;
  color: var(--text-tertiary);
}

.chat-panel__time {
  flex-shrink: 0;
  font-family: var(--font-sans);
  font-size: var(--text-caption);
  color: var(--text-tertiary);
}

.chat-panel__text {
  margin: 0;
  font-size: var(--text-body);
  color: var(--text-primary);
  line-height: 1.45;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.chat-panel__composer {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--chat-panel-inset, var(--space-md)) var(--space-md);
}

.chat-panel__error {
  margin: 0;
  font-family: var(--font-sans);
  font-size: var(--text-caption);
  color: var(--error);
  line-height: 1.4;
}

.chat-panel__input-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--control-h);
  gap: var(--space-sm);
  align-items: end;
}

.chat-panel__input {
  width: 100%;
  height: var(--control-h);
  max-height: 110px;
  padding: var(--space-sm) var(--space-md);
  font-size: var(--text-body);
  color: var(--text-primary);
  background: var(--bg-base);
  border: 1px solid var(--bg-overlay);
  border-radius: var(--radius-input);
  outline: none;
  resize: none;
  line-height: 1.4;
  transition: border-color var(--dur-fast) var(--ease-out);
}

.chat-panel__input:focus {
  border-color: var(--page-accent, var(--accent));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--page-accent, var(--accent)) 20%, transparent);
}

.chat-panel__input[aria-invalid='true'] {
  border-color: var(--error);
}

.chat-panel__send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--control-h);
  height: var(--control-h);
  color: var(--page-accent, var(--accent));
  background: transparent;
  border: 1px solid var(--bg-overlay);
  border-radius: var(--radius-btn);
  cursor: pointer;
  transition:
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    background var(--dur-fast) var(--ease-out);
}

.chat-panel__send:hover:not(:disabled) {
  border-color: var(--page-accent, var(--accent));
  background: color-mix(in srgb, var(--page-accent, var(--accent)) 10%, transparent);
}

.chat-panel__send:disabled {
  color: var(--text-tertiary);
  cursor: not-allowed;
}

@media (max-width: 860px) {
  .chat-panel--floating {
    position: fixed;
  }
}
</style>
