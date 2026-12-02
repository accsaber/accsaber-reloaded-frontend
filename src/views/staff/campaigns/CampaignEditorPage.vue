<script setup lang="ts">
import IconButton from '@/components/common/IconButton.vue'
import BaseBanner from '@/components/common/BaseBanner.vue'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import BaseTabs from '@/components/common/BaseTabs.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import HintTooltip from '@/components/common/HintTooltip.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import CampaignPresenceActionGlyph from '@/views/staff/campaigns/CampaignPresenceActionGlyph.vue'
import ChatPanel from '@/components/domain/ChatPanel.vue'
import ChatRelays from '@/components/domain/ChatRelays.vue'
import { useChatRelays } from '@/composables/useChatRelays'
import CampaignRoadmap from '@/components/domain/CampaignRoadmap.vue'
import ComplexityBadge from '@/components/domain/ComplexityBadge.vue'
import SongTitle from '@/components/domain/SongTitle.vue'
import { formatDifficulty } from '@/utils/mappers'
import {
  colorForUser,
  useCampaignPresence,
  type PresenceAction,
  type PresencePeer,
} from '@/composables/useCampaignPresence'
import { useChat } from '@/composables/useChat'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { usePageMeta } from '@/composables/usePageMeta'
import { pickCoverUrl } from '@/utils/media'
import { useThemeStore } from '@/stores/theme'
import { computed, defineAsyncComponent, onMounted, provide, ref, watch } from 'vue'
import CampaignRoadmapToolLayer from './CampaignRoadmapToolLayer.vue'
import CampaignTrayIcon from './CampaignTrayIcon.vue'
import CampaignTrayRail from './CampaignTrayRail.vue'
import CampaignTrays from './CampaignTrays.vue'
import { CAMPAIGN_EDITOR_KEY } from './campaignEditorContext'
import { useCampaignEditor } from './useCampaignEditor'
import { useCampaignRoadmapTools, type RoadmapCursorPayload } from './useCampaignRoadmapTools'
import { TRAY_TITLES } from './useCampaignTrays'
import { useCampaignTutorial } from './useCampaignTutorial'
import './campaignEditorFields.css'
import './trays/campaignTray.css'

const MapPickerModal = defineAsyncComponent(() => import('@/components/domain/MapPickerModal.vue'))
const CampaignCollaboratorPicker = defineAsyncComponent(() => import('./CampaignCollaboratorPicker.vue'))
const CampaignItemPicker = defineAsyncComponent(() => import('./CampaignItemPicker.vue'))
const CampaignGlobalMapSearch = defineAsyncComponent(() => import('@/components/domain/CampaignGlobalMapSearch.vue'))
const CampaignTutorialModal = defineAsyncComponent(() => import('./CampaignTutorialModal.vue'))

const CANVAS_MODES = [
  { key: 'drag', label: 'Drag' },
  { key: 'connect', label: 'Connect' },
  { key: 'select', label: 'Select' },
]

const editor = useCampaignEditor()
provide(CAMPAIGN_EDITOR_KEY, editor)

usePageMeta({
  title: computed(() =>
    editor.doc.campaign.value?.name
      ? `Editing ${editor.doc.campaign.value.name} | AccSaber`
      : 'New Campaign | AccSaber',
  ),
  description: 'Campaign editor.',
})

const { doc, access, collaborators, selection, vertices, connections, nodes, barriers } = editor
const { texts, mapSources, trays, lifecycle, rewards, accent } = editor
const { campaign, loading, error, actionPending, actionError, requirementDirtyIds } = doc
const { isUnsavedDraft, reloadFromRemote, setChangeBroadcaster } = doc
const { auth, isCurator, isCreator, canAccess, editable } = access
const { isCollaborator, showCollaboratorPicker, existingCollaboratorIds } = collaborators
const { handleCollaboratorPicked } = collaborators
const { selectedId, selectedIdList, selectedCount } = selection
const { selectedDifficulty, selectedBarrier, selectedText, gridLock, toggleGridLock } = vertices
const { handleMove, handleMoveMany, setViewCenterProvider, canvasFrame } = vertices
const { selectedEdges, selectedEdge, selectedEdgeEndpoints } = connections
const { hasConnections, handleConnect, handleDisconnect } = connections
const { removeSelectedNode, unrankedNodes } = nodes
const { canAddBarrier, barrierPlacementMode, toggleBarrierPlacement, placeBarrierOnEdge } = barriers
const { removeSelectedBarrier, pickModeBarrierId } = barriers
const { addText, removeSelectedText } = texts
const { showMapPicker, openMapPicker, closeMapPicker, handleMapsPicked, submitGlobalAdd } =
  mapSources
const { campaignGenreBeatsaverSlugs, usedMapDifficultyIds, showRepoint, closeRepoint } = mapSources
const { submitRepoint } = mapSources
const { activeTray, activeTrayIsNode, activeTrayIsBarrier, closeTray, campaignTrays } = trays
const { handleSelect, handleSelectMany, handleToggleSelect, handleDeselect } = trays
const { handleEmptyClick, handleEdgeSelect } = trays
const { showRepublishWarning, publishConfirm, performPublish, performUnpublish } = lifecycle
const { itemPickerFor, handleItemPicked } = rewards
const { terminalMode } = editor.meta

const canvasMode = ref<'drag' | 'connect' | 'select'>('drag')

type TrayGroup = 'campaign' | 'node'

const mobile = useMediaQuery('(max-width: 860px)')
const menuGroup = ref<TrayGroup | null>(null)
const hasSelection = computed(() => selectedCount.value > 0 || selectedEdges.value.length > 0)

function toggleMenu(group: TrayGroup) {
  closeTray()
  menuGroup.value = menuGroup.value === group ? null : group
}

function backToMenu() {
  const group = campaignTrays.value.some((tray) => tray.id === activeTray.value) ? 'campaign' : 'node'
  closeTray()
  menuGroup.value = group
}

watch(activeTray, (tray) => {
  if (tray) menuGroup.value = null
})

watch(hasSelection, (selected) => {
  if (!selected && menuGroup.value === 'node') menuGroup.value = null
})

const roadmapRef = ref<InstanceType<typeof CampaignRoadmap> | null>(null)
setViewCenterProvider(() => roadmapRef.value?.getViewCenterCell() ?? null)

function snapshotCanvasFrame() {
  canvasFrame.value = roadmapRef.value?.getBackgroundFrame() ?? null
}

watch(
  () => activeTray.value === 'images',
  (open) => {
    if (open) snapshotCanvasFrame()
  },
  { flush: 'post' },
)
onMounted(() => {
  if (activeTray.value === 'images') snapshotCanvasFrame()
  void import('@/components/domain/MapPickerModal.vue')
  void import('./CampaignTutorialModal.vue')
})

const themeStore = useThemeStore()

const selectedCover = computed(() => pickCoverUrl(selectedDifficulty.value))

const trayHead = computed(() => {
  const barrier = selectedBarrier.value
  if (activeTrayIsBarrier.value && barrier) {
    return { icon: 'gate', title: 'Barrier Gate', grid: barrier, sub: '', action: 'Remove', run: removeSelectedBarrier }
  }
  const text = selectedText.value
  if (activeTray.value === 'text' && text) {
    return { icon: 'type', title: 'Text Element', grid: text, sub: '', action: 'Remove', run: removeSelectedText }
  }
  const edge = selectedEdge.value
  const ends = selectedEdgeEndpoints.value
  if (activeTray.value === 'connection' && edge && ends) {
    return {
      icon: 'arrow',
      title: 'Connection',
      grid: null,
      sub: `${ends.from} → ${ends.to}`,
      action: 'Disconnect',
      run: () => handleDisconnect(edge),
    }
  }
  return null
})

const { showTutorial, openTutorial, closeTutorial, maybeAutoShow } = useCampaignTutorial()

onMounted(() => {
  void maybeAutoShow(auth.userId)
})

const campaignIdRef = computed(() => campaign.value?.id ?? null)

const chat = useChat(campaignIdRef, {
  load: (id, params) => import('@/api/campaigns').then((m) => m.getCampaignChat(id, params)),
  send: (id, req) => import('@/api/campaigns').then((m) => m.sendCampaignChatMessage(id, req)),
})

const canChat = computed(() => (isCreator.value || isCollaborator.value) && !isUnsavedDraft.value)
const { relays, remove: removeRelay } = useChatRelays('campaignId', () => (canChat.value ? campaignIdRef.value : null))

const {
  peers: presencePeers,
  sendCursor,
  sendCursorOff,
  sendChange,
  sendTyping,
  sendTypingStop,
} = useCampaignPresence(campaignIdRef, editable, {
  onRemoteChange: () => void reloadFromRemote(),
  onChat: (message, edited) => (edited ? chat.amend(message) : chat.ingest(message)),
})
setChangeBroadcaster(sendChange)

const selfAction = ref<PresenceAction>('move')
const selfTyping = ref(false)

const selfPeer = computed<PresencePeer | null>(() => {
  const id = auth.userId
  if (!id) return null
  return {
    userId: id,
    name: auth.userProfile?.name ?? 'You',
    avatarUrl: auth.userProfile?.avatarUrl ?? '',
    color: colorForUser(id),
    x: null,
    y: null,
    action: selfAction.value,
    targetId: null,
    kind: null,
    tray: null,
    typing: selfTyping.value,
    lastSeen: 0,
    lastCursorAt: 0,
  }
})

const displayPeers = computed<PresencePeer[]>(() => {
  const self = editable.value ? selfPeer.value : null
  return self ? [self, ...presencePeers.value] : presencePeers.value
})

function onSelfTyping() {
  selfTyping.value = true
  sendTyping()
}

function onSelfTypingStop() {
  selfTyping.value = false
  sendTypingStop()
}

function onCursorMove(payload: RoadmapCursorPayload) {
  selfAction.value = payload.action
  sendCursor(payload.x, payload.y, payload.action, payload.targetId, payload.kind, payload.tray)
}

const roadmapTools = useCampaignRoadmapTools({
  editable: () => editable.value,
  mode: () => canvasMode.value,
  barrierPlacement: () => barrierPlacementMode.value,
  selectedId: () => selectedId.value,
  onConnect: handleConnect,
  onDisconnect: handleDisconnect,
  onPlaceBarrier: placeBarrierOnEdge,
  presence: {
    peers: () => presencePeers.value,
    activeTray: () => activeTray.value,
    onCursor: onCursorMove,
    onCursorOff: sendCursorOff,
  },
})

const TRAY_ACTIVITY: Record<string, string> = {
  rewards: 'Establishing rewards',
  completion: 'Establishing rewards',
  barrierRewards: 'Establishing rewards',
  requirement: 'Setting a goal',
  unlock: 'Setting a goal',
  text: 'Writing text',
  shape: 'Styling a node',
  barrierCondition: 'Configuring a barrier',
  barrierAffected: 'Configuring a barrier',
  barrierStyle: 'Configuring a barrier',
  milestone: 'Linking a milestone',
  tags: 'Tagging the campaign',
  identity: 'Editing campaign details',
  settings: 'Editing campaign details',
  images: 'Editing campaign details',
  status: 'Editing campaign details',
}

function peerActivity(p: PresencePeer): string {
  if (p.typing) return 'Typing in chat…'
  if (p.action === 'connect') return 'Connecting nodes'
  if (p.action === 'place') return 'Building a barrier'
  if (p.action === 'drag') {
    if (p.kind === 'barrier') return 'Moving a barrier'
    if (p.kind === 'text') return 'Moving text'
    return 'Moving a node'
  }
  if (p.action === 'edit' || p.action === 'select') {
    if (p.tray && TRAY_ACTIVITY[p.tray]) return TRAY_ACTIVITY[p.tray]
    if (p.kind === 'text') return 'Writing text'
    if (p.kind === 'barrier') return 'Editing a barrier'
    if (p.kind === 'node') return 'Editing a node'
    return 'Editing fields'
  }
  return 'Looking around'
}
</script>

<template>
  <div
    class="campaign-editor"
    :class="{ 'campaign-editor--backdrop': themeStore.hasBackdrop }"
    :style="{ '--page-accent': accent }"
  >
    <template v-if="loading">
      <div class="campaign-editor__ghost">
        <SkeletonLoader height="100%" />
      </div>
    </template>

    <template v-else-if="error || !campaign">
      <EmptyState :message="error ?? 'Campaign not found.'" />
    </template>

    <template v-else-if="!auth.isLoggedIn && !isCurator">
      <EmptyState message="Log in to edit a campaign." />
    </template>

    <template v-else-if="!canAccess">
      <EmptyState message="You can only edit your own campaigns." />
    </template>

    <template v-else>
      <main class="campaign-editor__canvas" aria-label="Campaign roadmap">
        <CampaignRoadmap
          ref="roadmapRef"
          :difficulties="campaign.difficulties"
          :barriers="campaign.barriers"
          :texts="campaign.texts"
          :accent-color="accent"
          :background-url="campaign.backgroundUrl"
          :background-color="campaign.backgroundColor"
          :background-placement="campaign.background"
          :show-starfield="!campaign.backgroundUrl"
          :focus-id="selectedId"
          :follow-focus="false"
          :default-scale="1.3"
          :selected-id="selectedId"
          :selected-ids="selectedIdList"
          :selected-edges="selectedEdges"
          :highlight-barrier-id="pickModeBarrierId"
          :barrier-placement="barrierPlacementMode"
          :editable="editable"
          :grid-lock="gridLock"
          :show-terminal="terminalMode"
          :flag-missing-rewards="true"
          :mode="canvasMode"
          :tools="roadmapTools"
          @select="handleSelect"
          @select-many="handleSelectMany"
          @toggle-select="handleToggleSelect"
          @deselect="handleDeselect"
          @move="handleMove"
          @move-many="handleMoveMany"
          @empty-click="handleEmptyClick"
          @edge-select="handleEdgeSelect"
        >
          <template #tools="{ layer, edge }">
            <CampaignRoadmapToolLayer :tools="roadmapTools" :layer="layer" :edge="edge" />
          </template>
          <template #actions>
            <div v-if="editable" class="campaign-editor__add-cluster" aria-label="Add to roadmap">
              <BaseButton variant="primary" @click="openMapPicker">
                <CampaignTrayIcon name="plus" :size="16" />
                Add Node
              </BaseButton>
              <BaseButton
                :class="{ 'campaign-editor__picking': barrierPlacementMode }"
                :disabled="!canAddBarrier"
                :title="
                  campaign.progressionAgnostic
                    ? 'Needs an ordered campaign'
                    : !hasConnections
                      ? 'Connect two nodes first'
                      : ''
                "
                @click="toggleBarrierPlacement"
              >
                <CampaignTrayIcon name="gate" :size="16" />
                {{ barrierPlacementMode ? 'Pick an Arrow' : 'Add Barrier' }}
              </BaseButton>
              <BaseButton @click="addText">
                <CampaignTrayIcon name="type" :size="16" />
                Add Text
              </BaseButton>
            </div>
          </template>
        </CampaignRoadmap>

        <div
          v-if="displayPeers.length"
          class="campaign-editor__presence"
          aria-label="Collaborators editing now"
        >
          <HintTooltip
            v-for="p in displayPeers.slice(0, 6)"
            :key="p.userId"
            variant="bare"
            as="span"
            side="below"
            align="end"
            class="campaign-editor__presence-avatar"
            :style="{ '--peer-color': p.color }"
            :text="`${p.userId === auth.userId ? 'You' : p.name}: ${peerActivity(p)}`"
          >
            <template #trigger>
              <img v-if="p.avatarUrl" :src="p.avatarUrl" :alt="p.name" />
              <span v-else class="campaign-editor__presence-initial">{{ p.name.charAt(0) }}</span>
              <span class="campaign-editor__presence-status" aria-hidden="true">
                <span v-if="p.typing" class="campaign-editor__presence-dots">
                  <i></i><i></i><i></i>
                </span>
                <svg
                  v-else
                  class="campaign-editor__presence-glyph"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--text-primary)"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <CampaignPresenceActionGlyph :action="p.action" />
                </svg>
              </span>
            </template>
          </HintTooltip>
          <span v-if="displayPeers.length > 6" class="campaign-editor__presence-more">
            +{{ displayPeers.length - 6 }}
          </span>
        </div>

        <BaseButton class="campaign-editor__back" href="/campaigns">
          <CampaignTrayIcon name="back" :size="16" />
          <span class="campaign-editor__wide-label">Campaigns</span>
        </BaseButton>

        <div class="campaign-editor__banners">
          <Transition name="campaign-editor__banner">
            <BaseBanner
              v-if="actionError"
              class="campaign-editor__banner"
              variant="error"
              role="alert"
              @close="actionError = null"
            >
              <template #icon>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="13" />
                  <line x1="12" y1="16.5" x2="12" y2="16.51" />
                </svg>
              </template>
              <span class="campaign-editor__banner-text">{{ actionError }}</span>
            </BaseBanner>
          </Transition>
        </div>

        <div v-if="editable" class="campaign-editor__toolbar">
          <BaseTabs
            variant="segmented"
            label="Canvas mode"
            :tabs="CANVAS_MODES"
            :model-value="canvasMode"
            @update:model-value="canvasMode = $event as typeof canvasMode"
          />

          <BaseButton
            :class="{ 'campaign-editor__picking': !gridLock }"
            :aria-pressed="gridLock"
            :aria-label="gridLock ? 'Grid snapping on' : 'Grid snapping off'"
            :title="
              gridLock ? 'Snaps to the grid. Hold Alt to place freely.' : 'Free placement. Hold Alt to snap.'
            "
            @click="toggleGridLock"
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
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path v-if="gridLock" d="M8 11V7a4 4 0 0 1 8 0v4" />
              <path v-else d="M8 11V7a4 4 0 0 1 7.5-2" />
            </svg>
            <span class="campaign-editor__wide-label">{{ gridLock ? 'Grid' : 'Free' }}</span>
          </BaseButton>
        </div>

        <ChatPanel
          v-if="canChat"
          floating
          title="Team chat"
          placeholder="Message your collaborators"
          empty-text="No messages yet"
          :author-color="colorForUser"
          :chat="chat"
          @typing="onSelfTyping"
          @typing-stop="onSelfTypingStop"
        >
          <template #actions>
            <ChatRelays :relays="relays" :can-remove="isCreator" @remove="removeRelay" />
          </template>
        </ChatPanel>
      </main>

      <nav
        v-if="mobile"
        class="campaign-editor__dock"
        :class="{ 'campaign-editor__dock--chat': canChat }"
        aria-label="Editor tools"
      >
        <BaseButton
          :class="{ 'campaign-editor__dock-active': menuGroup === 'campaign' }"
          :aria-expanded="menuGroup === 'campaign'"
          @click="toggleMenu('campaign')"
        >
          <CampaignTrayIcon name="flag" :size="16" />
          Campaign
        </BaseButton>
        <BaseButton
          :class="{ 'campaign-editor__dock-active': menuGroup === 'node' }"
          :aria-expanded="menuGroup === 'node'"
          :disabled="!hasSelection"
          @click="toggleMenu('node')"
        >
          <CampaignTrayIcon name="target" :size="16" />
          {{ hasSelection ? 'Node' : 'Select a Node' }}
        </BaseButton>
      </nav>

      <Transition name="campaign-editor__tray" appear>
        <CampaignTrayRail
          v-if="!mobile || menuGroup"
          :group="mobile ? menuGroup : null"
          @tutorial="openTutorial"
          @close="menuGroup = null"
        />
      </Transition>

      <Transition name="campaign-editor__tray">
        <section v-if="activeTray" class="campaign-editor__tray" aria-label="Editor tray">
          <header class="campaign-editor__tray-head">
            <IconButton v-if="mobile" icon="back" label="Back to tools" @click="backToMenu" />
            <h2 class="card-title">{{ TRAY_TITLES[activeTray] }}</h2>
            <IconButton icon="close" label="Close tray" @click="closeTray" />
          </header>

          <div v-if="activeTrayIsNode && selectedDifficulty" class="campaign-editor__node-song">
            <div class="campaign-editor__node-cover">
              <img
                v-if="selectedCover"
                :src="selectedCover"
                :alt="selectedDifficulty.songName"
                loading="lazy"
              />
            </div>
            <div class="campaign-editor__node-song-meta">
              <h3>
                <SongTitle :name="selectedDifficulty.songName"
                  :sub-name="selectedDifficulty.songSubName" />
              </h3>
              <p>{{ selectedDifficulty.songAuthor }} · {{ selectedDifficulty.mapAuthor }}</p>
              <p class="campaign-editor__node-diff">
                {{ formatDifficulty(selectedDifficulty.difficulty) }}
                <span v-if="selectedDifficulty.complexity != null">·</span>
                <ComplexityBadge
                  v-if="selectedDifficulty.complexity != null"
                  :complexity="selectedDifficulty.complexity"
                />
                <span>· Grid {{ selectedDifficulty.positionX }},{{ selectedDifficulty.positionY }}</span>
              </p>
            </div>
            <BaseButton
              v-if="editable"
              size="sm"
              variant="destructive"
              class="campaign-editor__node-remove"
              :loading="actionPending"
              @click="removeSelectedNode"
            >
              Remove
            </BaseButton>
          </div>

          <div v-if="trayHead" class="campaign-editor__barrier-head">
            <span class="campaign-editor__barrier-head-icon" aria-hidden="true">
              <CampaignTrayIcon :name="trayHead.icon" />
            </span>
            <div class="campaign-editor__barrier-head-meta">
              <h3>{{ trayHead.title }}</h3>
              <p v-if="trayHead.grid">Grid {{ trayHead.grid.positionX }},{{ trayHead.grid.positionY }}</p>
              <p v-else>{{ trayHead.sub }}</p>
            </div>
            <BaseButton
              v-if="editable"
              size="sm"
              variant="destructive"
              :loading="actionPending"
              @click="trayHead.run"
            >
              {{ trayHead.action }}
            </BaseButton>
          </div>

          <div class="campaign-editor__tray-body">
            <CampaignTrays />
          </div>
        </section>
      </Transition>

      <MapPickerModal
        v-if="showMapPicker"
        title="Add Nodes"
        used-label="In Campaign"
        used-title="Already a node here"
        :commit-label="(n) => `Add ${n} ${n === 1 ? 'Node' : 'Nodes'}`"
        :loading="actionPending"
        :global-submit="submitGlobalAdd"
        :initial-genre-slugs="campaignGenreBeatsaverSlugs"
        :used-difficulty-ids="usedMapDifficultyIds"
        @close="closeMapPicker"
        @pick="handleMapsPicked"
      />

      <BaseModal
        v-if="showRepoint"
        :open="true"
        title="Change Map / Version"
        max-width="900px"
        @close="closeRepoint"
      >
        <CampaignGlobalMapSearch mode="repoint" :submit="submitRepoint" />
      </BaseModal>

      <CampaignItemPicker
        v-if="itemPickerFor"
        :loading="actionPending"
        :unrestricted="!!campaign?.official"
        @close="itemPickerFor = null"
        @pick="handleItemPicked"
      />

      <CampaignCollaboratorPicker
        v-if="showCollaboratorPicker"
        :loading="actionPending"
        :existing-ids="Array.from(existingCollaboratorIds)"
        @close="showCollaboratorPicker = false"
        @pick="handleCollaboratorPicked"
      />

      <CampaignTutorialModal v-if="showTutorial" :accent="accent" @close="closeTutorial" />

      <BaseModal
        v-if="publishConfirm"
        :open="true"
        :title="
          publishConfirm === 'publish' ? 'Publish this campaign?' : 'Unpublish this campaign?'
        "
        @close="publishConfirm = null"
      >
        <div class="campaign-editor__warn">
          <template v-if="publishConfirm === 'publish'">
            <p>Any player will be able to find and start it.</p>
            <div v-if="unrankedNodes.length" class="campaign-editor__warn-unranked">
              <p>
                {{ unrankedNodes.length }} unranked
                {{ unrankedNodes.length === 1 ? 'map' : 'maps' }}. It cannot be curated while
                {{ unrankedNodes.length === 1 ? 'it stays' : 'they stay' }} unranked:
              </p>
              <ul>
                <li v-for="n in unrankedNodes" :key="n.id">{{ n.songName }}</li>
              </ul>
            </div>
          </template>
          <template v-else>
            <p>It goes offline and every player's progress on it resets.</p>
          </template>
        </div>
        <template #footer>
          <BaseButton :disabled="actionPending" @click="publishConfirm = null">Cancel</BaseButton>
          <BaseButton
            v-if="publishConfirm === 'publish'"
            variant="primary"
            :loading="actionPending"
            @click="performPublish"
          >
            Publish
          </BaseButton>
          <BaseButton
            v-else
            variant="destructive"
            :loading="actionPending"
            @click="performUnpublish"
          >
            Unpublish
          </BaseButton>
        </template>
      </BaseModal>

      <BaseModal
        v-if="showRepublishWarning"
        :open="true"
        title="Recalculate player progress?"
        @close="showRepublishWarning = false"
      >
        <div class="campaign-editor__warn">
          <p>
            You changed the requirement on {{ requirementDirtyIds.size }}
            {{ requirementDirtyIds.size === 1 ? 'map' : 'maps' }}. Republishing recalculates:
          </p>
          <ul>
            <li>Clears made under the old requirement are removed.</li>
            <li>Players who no longer meet it go back to in-progress.</li>
            <li v-if="campaign && !campaign.progressionAgnostic">
              Every map after a changed one is recalculated too.
            </li>
          </ul>
        </div>
        <template #footer>
          <BaseButton :disabled="actionPending" @click="showRepublishWarning = false">
            Cancel
          </BaseButton>
          <BaseButton variant="primary" :loading="actionPending" @click="performPublish">
            Publish Anyway
          </BaseButton>
        </template>
      </BaseModal>
    </template>
  </div>
</template>

<style scoped>
.campaign-editor {
  position: fixed;
  inset: var(--navbar-height) 0 0 0;
  width: 100%;
  background: var(--bg-base);
  overflow: hidden;
}

.campaign-editor--backdrop {
  background: transparent;
}

.campaign-editor__ghost {
  position: absolute;
  top: calc(var(--space-md) * 2 + var(--control-h));
  left: var(--space-md);
  bottom: var(--space-md);
  width: 88px;
}

.campaign-editor__canvas {
  position: absolute;
  inset: 0;
  z-index: 1;
  animation: placeholder-in var(--dur-enter) var(--ease-out) backwards;
}

.campaign-editor__back {
  position: absolute;
  top: var(--space-md);
  left: var(--space-md);
  z-index: 4;
  pointer-events: auto;
}

.campaign-editor__presence {
  position: absolute;
  top: var(--space-md);
  right: var(--space-md);
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  z-index: 4;
  pointer-events: none;
}

.campaign-editor__presence .campaign-editor__presence-avatar {
  position: relative;
  width: var(--control-h);
  height: var(--control-h);
  border-radius: var(--radius-avatar);
  border: 2px solid var(--peer-color);
  background: var(--bg-elevated);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
  transition: transform var(--dur-fast) var(--ease-out);
  animation: settle-in var(--dur-enter) var(--ease-out) backwards;
}

.campaign-editor__presence .campaign-editor__presence-avatar:hover,
.campaign-editor__presence .campaign-editor__presence-avatar:focus-visible {
  transform: translateY(2px) scale(1.08);
  z-index: 5;
}

.campaign-editor__presence-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: var(--radius-card);
}

.campaign-editor__presence-status {
  position: absolute;
  bottom: -6px;
  right: -6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 var(--space-xs);
  background: var(--peer-color);
  border: 1.5px solid var(--bg-base);
  border-radius: var(--radius-pill);
}

.campaign-editor__presence-glyph {
  width: 11px;
  height: 11px;
}

.campaign-editor__presence-dots {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.campaign-editor__presence-dots i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--text-primary);
  animation: presence-typing 1.2s ease-in-out infinite;
}

.campaign-editor__presence-dots i:nth-child(2) {
  animation-delay: 0.2s;
}

.campaign-editor__presence-dots i:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes presence-typing {
  0%,
  60%,
  100% {
    opacity: 0.3;
  }
  30% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .campaign-editor__presence-dots i {
    animation: none;
    opacity: 0.85;
  }
}

.campaign-editor__presence-initial {
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--text-primary);
}

.campaign-editor__presence-more {
  margin-left: 6px;
  font-size: var(--text-caption);
  color: var(--text-secondary);
  font-weight: 600;
}

.campaign-editor__banners {
  position: absolute;
  top: calc(var(--space-md) + 44px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 6;
  width: min(640px, calc(100% - var(--space-2xl)));
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  pointer-events: none;
}

.campaign-editor__banner {
  margin: 0;
  pointer-events: auto;
}

.campaign-editor__banner-text {
  line-height: 1.45;
}

.campaign-editor__banner-enter-active,
.campaign-editor__banner-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.campaign-editor__banner-enter-from,
.campaign-editor__banner-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.campaign-editor__add-cluster {
  display: inline-flex;
  gap: var(--space-sm);
  pointer-events: auto;
}

.campaign-editor__picking,
.campaign-editor__picking:hover:not(:disabled) {
  color: var(--warning);
  border-color: var(--warning);
}

.campaign-editor__toolbar {
  position: absolute;
  top: var(--space-md);
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.campaign-editor__tray {
  position: absolute;
  top: calc(var(--space-md) * 2 + var(--control-h));
  left: calc(var(--space-md) + 88px + var(--space-sm));
  bottom: var(--space-md);
  z-index: 5;
  display: flex;
  flex-direction: column;
  width: clamp(300px, 26vw, 360px);
  background: var(--bg-surface);
  border: 1px solid var(--bg-overlay);
  border-radius: var(--radius-card);
  overflow: hidden;
  pointer-events: auto;
}

.campaign-editor__tray-enter-active,
.campaign-editor__tray-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.campaign-editor__tray-enter-from,
.campaign-editor__tray-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}

.campaign-editor__tray-head {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-md) 0;
}

.campaign-editor__tray-head h2 {
  flex: 1;
  min-width: 0;
}

.campaign-editor__tray > .campaign-editor__node-song,
.campaign-editor__tray > .campaign-editor__barrier-head {
  padding: var(--space-md) var(--space-md) 0;
}

.campaign-editor__tray-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-md);
  scrollbar-width: thin;
  scrollbar-color: var(--bg-overlay) transparent;
}

.campaign-editor__tray-body::-webkit-scrollbar {
  width: 5px;
}
.campaign-editor__tray-body::-webkit-scrollbar-thumb {
  background: var(--bg-overlay);
  border-radius: var(--radius-btn);
}

.campaign-editor__node-song {
  display: grid;
  grid-template-columns: 56px 1fr auto;
  gap: var(--space-sm);
  align-items: flex-start;
}

.campaign-editor__node-cover {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-card);
  overflow: hidden;
  background: var(--bg-elevated);
}

.campaign-editor__node-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.campaign-editor__node-song-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.campaign-editor__node-song-meta h3 {
  margin: 0;
  font-size: var(--text-card-title);
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
}

.campaign-editor__node-song-meta p {
  margin: 0;
  font-size: var(--text-caption);
  color: var(--text-secondary);
}

.campaign-editor__node-song-meta .campaign-editor__node-diff {
  color: var(--text-tertiary);
}

.campaign-editor__node-remove {
  align-self: start;
}

.campaign-editor__barrier-head {
  display: grid;
  grid-template-columns: 40px 1fr auto;
  gap: var(--space-sm);
  align-items: center;
}

.campaign-editor__barrier-head-icon {
  display: inline-flex;
  justify-content: center;
  color: var(--text-secondary);
}

.campaign-editor__barrier-head-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.campaign-editor__barrier-head-meta h3 {
  margin: 0;
  font-size: var(--text-card-title);
  font-weight: 600;
  color: var(--text-primary);
}

.campaign-editor__barrier-head-meta p {
  margin: 0;
  font-size: var(--text-caption);
  color: var(--text-tertiary);
}

.campaign-editor__warn {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  font-size: var(--text-body);
  color: var(--text-secondary);
  line-height: 1.55;
}

.campaign-editor__warn p {
  margin: 0;
  color: var(--text-primary);
}

.campaign-editor__warn ul {
  margin: 0;
  padding-left: 1.1em;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.campaign-editor__warn-unranked {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  color: var(--warning);
}

.campaign-editor__warn-unranked ul {
  max-height: 160px;
  overflow-y: auto;
  scrollbar-width: thin;
}

@media (max-width: 860px) {
  .campaign-editor {
    --dock-h: calc(var(--control-h) + var(--space-sm) * 2 + env(safe-area-inset-bottom));
    --chat-w: 96px;
  }

  .campaign-editor__canvas {
    z-index: auto;
    bottom: var(--dock-h);
  }

  .campaign-editor__ghost {
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    height: var(--dock-h);
  }

  .campaign-editor__wide-label {
    display: none;
  }

  .campaign-editor__toolbar {
    left: calc(var(--space-md) + var(--control-h) + var(--space-sm));
    transform: none;
  }

  .campaign-editor__back {
    width: var(--control-h);
    padding: 0;
  }

  .campaign-editor__toolbar :deep(.base-tabs__tab) {
    padding: 0 var(--space-sm);
  }

  .campaign-editor__presence,
  .campaign-editor__banners {
    top: calc(var(--space-md) + var(--control-h) + var(--space-sm));
  }

  .campaign-editor__dock {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 5;
    display: flex;
    gap: var(--space-sm);
    height: var(--dock-h);
    padding: var(--space-sm) var(--space-md) calc(var(--space-sm) + env(safe-area-inset-bottom));
    background: var(--bg-surface);
    border-top: 1px solid var(--bg-overlay);
    animation: settle-in var(--dur-enter) var(--ease-out) backwards;
  }

  .campaign-editor__dock--chat {
    padding-right: calc(var(--space-md) + var(--chat-w) + var(--space-sm));
  }

  .campaign-editor__dock > * {
    flex: 1 1 0;
    min-width: 0;
  }

  .campaign-editor__dock-active,
  .campaign-editor__dock-active:hover:not(:disabled) {
    color: var(--page-accent);
    border-color: var(--page-accent);
  }

  .campaign-editor__canvas :deep(.chat-panel--floating:not(.chat-panel--open)) {
    position: absolute;
    right: var(--space-md);
    bottom: calc(-1 * (var(--control-h) + var(--space-sm)) - 1px);
  }

  .campaign-editor__canvas :deep(.chat-panel__toggle) {
    width: var(--chat-w);
    justify-content: center;
  }

  .campaign-editor__canvas :deep(.chat-panel--floating.chat-panel--open) {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 8;
  }

  .campaign-editor__canvas :deep(.chat-panel--open .chat-panel__panel) {
    width: 100%;
    height: 60dvh;
    padding-bottom: env(safe-area-inset-bottom);
    border-bottom: none;
    border-radius: var(--radius-modal) var(--radius-modal) 0 0;
  }

  .campaign-editor__tray {
    position: fixed;
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 7;
    width: auto;
    max-height: 70dvh;
    padding-bottom: env(safe-area-inset-bottom);
    border-bottom: none;
    border-radius: var(--radius-modal) var(--radius-modal) 0 0;
  }

  .campaign-editor__tray-enter-active {
    transition: transform var(--dur-enter) var(--ease-out);
  }

  .campaign-editor__tray-leave-active {
    transition: transform var(--dur-exit) var(--ease-in);
  }

  .campaign-editor__tray-enter-from,
  .campaign-editor__tray-leave-to {
    opacity: 1;
    transform: translateY(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .campaign-editor__tray-enter-active,
  .campaign-editor__tray-leave-active {
    transition: opacity var(--dur-fast) var(--ease-out);
  }

  .campaign-editor__tray-enter-from,
  .campaign-editor__tray-leave-to {
    transform: none;
  }
}
</style>
