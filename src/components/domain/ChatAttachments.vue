<script setup lang="ts">
import type { ChatAttachment } from '@/types/api/chat'
import { computed, ref } from 'vue'

type Kind = 'image' | 'video' | 'audio' | 'file'

const KINDS: Record<string, Kind> = {
  webp: 'image',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  mp4: 'video',
  webm: 'video',
  mov: 'video',
  mp3: 'audio',
  ogg: 'audio',
  wav: 'audio',
}

const MAX_HEIGHT = 240

const props = defineProps<{ attachments: ChatAttachment[] }>()

const broken = ref(new Set<string>())

function fileName(a: ChatAttachment): string {
  const path = a.url.split(/[?#]/)[0]!
  return a.name || decodeURIComponent(path.slice(path.lastIndexOf('/') + 1)) || 'File'
}

function extension(value: string): string {
  return value.split(/[?#]/)[0]!.split('.').pop()!.toLowerCase()
}

function box(a: ChatAttachment): Record<string, string> | undefined {
  if (!a.width || !a.height) return undefined
  const width = Math.min(a.width, (MAX_HEIGHT * a.width) / a.height)
  return { width: `${Math.round(width)}px`, aspectRatio: `${a.width} / ${a.height}` }
}

const items = computed(() =>
  props.attachments
    .filter((a) => a.url.startsWith('https://'))
    .map((a) => ({
      url: a.url,
      name: fileName(a),
      kind: broken.value.has(a.url) ? 'file' : (KINDS[extension(a.url)] ?? KINDS[extension(fileName(a))] ?? 'file'),
      box: box(a),
    })),
)

function markBroken(url: string) {
  broken.value = new Set(broken.value).add(url)
}
</script>

<template>
  <div class="chat-files">
    <template v-for="item in items" :key="item.url">
      <a
        v-if="item.kind === 'image'"
        class="chat-files__media"
        :href="item.url"
        target="_blank"
        rel="noopener noreferrer"
        :style="item.box"
      >
        <img :src="item.url" :alt="item.name" loading="lazy" @error="markBroken(item.url)" />
      </a>
      <video
        v-else-if="item.kind === 'video'"
        class="chat-files__media"
        :src="item.url"
        :style="item.box"
        :aria-label="item.name"
        controls
        preload="metadata"
        @error="markBroken(item.url)"
      />
      <audio
        v-else-if="item.kind === 'audio'"
        class="chat-files__audio"
        :src="item.url"
        :aria-label="item.name"
        controls
        preload="none"
        @error="markBroken(item.url)"
      />
      <a v-else class="chat-files__file" :href="item.url" target="_blank" rel="noopener noreferrer" download>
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
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span class="chat-files__name">{{ item.name }}</span>
      </a>
    </template>
  </div>
</template>

<style scoped>
.chat-files {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-xs);
  min-width: 0;
}

.chat-files__media {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: hidden;
  background: var(--bg-base);
  border-radius: var(--radius-btn);
}

.chat-files__media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.chat-files__audio {
  width: 260px;
  max-width: 100%;
  height: var(--control-h);
}

.chat-files__file {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  max-width: 100%;
  height: var(--control-h);
  color: var(--text-primary);
  text-decoration: none;
  transition: color var(--dur-fast) var(--ease-out);
}

.chat-files__file:hover {
  color: var(--page-accent, var(--accent));
}

.chat-files__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-body);
}
</style>
