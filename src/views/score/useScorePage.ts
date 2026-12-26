import { parseApiError } from '@/api/client'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { useCategoryStore } from '@/stores/categories'
import type { CurveResponse } from '@/types/api/categories'
import type { EquippedItemsResponse } from '@/types/api/items'
import type { PublicMapDifficultyResponse, PublicMapResponse } from '@/types/api/maps'
import type { PlayDetailResponse, PlayNote, PlayResponse } from '@/types/api/plays'
import type { LevelResponse, ScoreResponse, UserResponse } from '@/types/api/users'
import {
  attemptAccuracy, attemptCode, attemptOf, filterAttempts, mergeAttempts,
  type AccuracyRange, type Attempt, type AttemptFilters,
} from '@/utils/attempts'
import { TIME_RANGE_PARAMS } from '@/utils/constants'
import { calculateAp } from '@/utils/curveEval'
import { saveBlob } from '@/utils/download'
import { findDifficulty } from '@/utils/mapRoute'
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { inSection, type NotePair, type Section } from './cuts'

const MOST_PLAYS = 600
const RANGE_DELAY_MS = 150
const NO_FILTERS: AttemptFilters = { ends: [], fullCombo: false, sort: 'newest' }
const PLAY_SORTS = { newest: undefined, best: 'accuracy,desc', worst: 'accuracy,asc' }

export function useScorePage() {
  const route = useRoute()
  const router = useRouter()
  const categoryStore = useCategoryStore()

  const map = shallowRef<PublicMapResponse | null>(null)
  const difficulty = shallowRef<PublicMapDifficultyResponse | null>(null)
  const player = shallowRef<UserResponse | null>(null)
  const level = shallowRef<LevelResponse | null>(null)
  const equipped = shallowRef<EquippedItemsResponse>({})
  const curve = shallowRef<CurveResponse | null>(null)
  const scores = shallowRef<ScoreResponse[]>([])
  const plays = shallowRef<PlayResponse[]>([])
  const loading = ref(true)
  const failed = ref(false)
  const attemptsError = ref<string | null>(null)

  const filters = shallowRef(NO_FILTERS)
  const accuracyRange = shallowRef<AccuracyRange | null>(null)
  const settledRange = useDebouncedRef(accuracyRange, RANGE_DELAY_MS)
  const filtering = ref(false)
  const filterError = ref<string | null>(null)

  const play = shallowRef<PlayDetailResponse | null>(null)
  const notes = shallowRef<PlayNote[]>([])
  const playLoading = ref(false)
  const playError = ref<string | null>(null)
  const section = ref<Section | null>(null)
  const unscoredPublic = ref<boolean | null>(null)

  const rivalDate = ref('')
  const rivalPlay = shallowRef<PlayDetailResponse | null>(null)
  const rivalNotes = shallowRef<PlayNote[]>([])
  const rivalError = ref<string | null>(null)

  const downloadingReplay = ref(false)
  const replayError = ref<string | null>(null)

  const attempts = computed(() => mergeAttempts(scores.value, plays.value))
  const filteredAttempts = computed(() => filterAttempts(attempts.value, filters.value, settledRange.value))
  const best = computed(() => attempts.value.find((attempt) => attempt.score?.active))
  const selected = computed(() => {
    const code = route.query.attempt as string | undefined
    return (code && attemptOf(attempts.value, code)) || best.value || attempts.value[0]
  })
  const rivals = computed(() => attempts.value.filter((attempt) => attempt.play && attempt !== selected.value))
  const rival = computed(() => rivals.value.find((attempt) => attempt.date === rivalDate.value)
    ?? rivals.value.find((attempt) => attempt.score?.active)
    ?? rivals.value.find((attempt) => attempt.play?.endType === 'completed')
    ?? rivals.value[0])

  const category = computed(() => categoryStore.getCategoryCode(difficulty.value?.categoryId ?? '') ?? 'overall')
  const sectionNotes = computed(() => notes.value.filter((note) => inSection(note, section.value)))
  const pairs = computed<NotePair[]>(() => {
    const shared = Math.min(notes.value.length, rivalNotes.value.length)
    return notes.value.slice(0, shared).map((note, i) => ({ note, other: rivalNotes.value[i] }))
  })

  function apAt(accuracy: number | null): number | null {
    const complexity = difficulty.value?.complexity
    return curve.value && accuracy != null && complexity != null ? calculateAp(curve.value, accuracy, complexity) : null
  }

  function apOf(attempt: Attempt): number | null {
    return attempt.score ? attempt.score.ap : apAt(attemptAccuracy(attempt))
  }

  let pageRequest = 0
  let playRequest = 0
  let rivalRequest = 0
  let filterRequest = 0
  let olderPlays = false
  const loadedCuts = new Map<string, Promise<[PlayDetailResponse, PlayNote[]]>>()

  async function loadCuts(userId: string, endedAt: string): Promise<[PlayDetailResponse, PlayNote[]]> {
    const { getUserPlay, getUserPlayNotes } = await import('@/api/users')
    let request = loadedCuts.get(endedAt)
    if (!request) {
      request = Promise.all([getUserPlay(userId, endedAt), getUserPlayNotes(userId, endedAt)])
      request.catch(() => loadedCuts.delete(endedAt))
      loadedCuts.set(endedAt, request)
    }
    return request
  }

  function reset() {
    map.value = null
    difficulty.value = null
    player.value = null
    level.value = null
    equipped.value = {}
    scores.value = []
    plays.value = []
    olderPlays = false
    filters.value = NO_FILTERS
    accuracyRange.value = null
    filterRequest++
    filtering.value = false
    filterError.value = null
    section.value = null
    unscoredPublic.value = null
    rivalDate.value = ''
    rivalPlay.value = null
    rivalNotes.value = []
    loadedCuts.clear()
    attemptsError.value = null
    failed.value = false
    loading.value = true
  }

  async function loadAttempts(userId: string, mapDifficultyId: string, request: number) {
    const { getUserPlays, getUserScoresHistoric } = await import('@/api/users')
    const [scoreResult, playResult] = await Promise.allSettled([
      getUserScoresHistoric(userId, { mapDifficultyId, ...TIME_RANGE_PARAMS.all }),
      getUserPlays(userId, { mapDifficultyId, size: MOST_PLAYS }),
    ])
    if (request !== pageRequest) return
    if (scoreResult.status === 'fulfilled') scores.value = scoreResult.value
    if (playResult.status === 'fulfilled') {
      plays.value = playResult.value.content
      olderPlays = !playResult.value.last
    }
    const rejected = [scoreResult, playResult].find((result) => result.status === 'rejected')
    attemptsError.value = rejected ? parseApiError(rejected.reason, 'Could not load every attempt.').message : null
    loading.value = false
  }

  async function loadOlderMatches() {
    if (!olderPlays) return
    const request = ++filterRequest
    const { ends, fullCombo, sort } = filters.value
    const range = settledRange.value
    filterError.value = null
    filtering.value = ends.length > 0 || fullCombo || sort !== 'newest' || !!range
    if (!filtering.value) return
    try {
      const { getUserPlays } = await import('@/api/users')
      const { content } = await getUserPlays(player.value!.id, {
        mapDifficultyId: difficulty.value!.id,
        size: MOST_PLAYS,
        endType: ends,
        fullCombo: fullCombo || undefined,
        minAccuracy: range ? range[0] / 100 : undefined,
        maxAccuracy: range ? range[1] / 100 : undefined,
        sort: PLAY_SORTS[sort],
      })
      if (request !== filterRequest) return
      const known = new Set(plays.value.map((loaded) => loaded.endedAt))
      plays.value = [...plays.value, ...content.filter((match) => !known.has(match.endedAt))]
    } catch (err) {
      if (request !== filterRequest) return
      filterError.value = parseApiError(err, 'Could not filter every attempt.').message
    }
    filtering.value = false
  }

  async function loadLook(userId: string, request: number) {
    const [{ getUserLevel }, { getUserEquippedItems }] = await Promise.all([import('@/api/users'), import('@/api/items')])
    const [levelResult, equippedResult] = await Promise.allSettled([getUserLevel(userId), getUserEquippedItems(userId)])
    if (request !== pageRequest) return
    if (levelResult.status === 'fulfilled') level.value = levelResult.value
    if (equippedResult.status === 'fulfilled') equipped.value = equippedResult.value
  }

  async function load() {
    const request = ++pageRequest
    const { mapId, userId } = route.params as { mapId: string; userId: string }
    reset()
    void loadLook(userId, request)
    try {
      const [{ getMapByRef }, { getUser }] = await Promise.all([import('@/api/maps'), import('@/api/users')])
      const [fetchedMap, fetchedPlayer] = await Promise.all([
        getMapByRef(mapId, route.query.difficulty as string | undefined, route.query.characteristic as string | undefined),
        getUser(userId),
      ])
      if (request !== pageRequest) return
      if (fetchedPlayer.id !== userId) {
        void router.replace({ params: { mapId, userId: fetchedPlayer.id }, query: route.query })
        return
      }
      const found = findDifficulty(fetchedMap.difficulties, route.query)
        ?? fetchedMap.difficulties.find((d) => d.status === 'RANKED')
      if (!found) throw new Error('No ranked difficulty')
      map.value = fetchedMap
      player.value = fetchedPlayer
      difficulty.value = found
      await loadAttempts(userId, found.id, request)
    } catch {
      if (request !== pageRequest) return
      failed.value = true
      loading.value = false
    }
  }

  async function loadPlay(endedAt: string | undefined) {
    const request = ++playRequest
    playError.value = null
    replayError.value = null
    if (!player.value || !endedAt) {
      play.value = null
      notes.value = []
      playLoading.value = false
      return
    }
    playLoading.value = true
    try {
      const [detail, cuts] = await loadCuts(player.value.id, endedAt)
      if (request !== playRequest) return
      play.value = detail
      notes.value = cuts
    } catch (err) {
      if (request !== playRequest) return
      play.value = null
      notes.value = []
      playError.value = parseApiError(err, 'Could not load this attempt.').message
    }
    playLoading.value = false
  }

  async function loadRival() {
    const request = ++rivalRequest
    rivalError.value = null
    const endedAt = rival.value?.play?.endedAt
    if (!player.value || !endedAt) {
      rivalPlay.value = null
      rivalNotes.value = []
      return
    }
    try {
      const [detail, cuts] = await loadCuts(player.value.id, endedAt)
      if (request !== rivalRequest) return
      rivalPlay.value = detail
      rivalNotes.value = cuts
    } catch (err) {
      if (request === rivalRequest) rivalError.value = parseApiError(err, 'Could not load the other attempt.').message
    }
  }

  async function checkUnscored(attemptPlay: PlayResponse | undefined) {
    if (!attemptPlay?.hasReplay || attemptPlay.scored || unscoredPublic.value !== null) return
    const request = pageRequest
    const { isPlayPublic } = await import('@/api/users')
    const open = await isPlayPublic(player.value!.id, attemptPlay.endedAt).catch(() => null)
    if (request === pageRequest) unscoredPublic.value = open
  }

  async function downloadReplay() {
    const endedAt = selected.value?.play?.endedAt
    if (!player.value || !endedAt) return
    downloadingReplay.value = true
    replayError.value = null
    try {
      const { downloadPlayReplay } = await import('@/api/users')
      const { blob, filename } = await downloadPlayReplay(player.value.id, endedAt)
      saveBlob(blob, filename ?? `${player.value.id}.racc`)
    } catch (err) {
      if (endedAt === selected.value?.play?.endedAt) replayError.value = parseApiError(err, 'Could not download the replay.').message
    } finally {
      downloadingReplay.value = false
    }
  }

  function select(attempt: Attempt) {
    const { attempt: _, ...query } = route.query
    void router.replace({ query: attempt === best.value ? query : { ...query, attempt: attemptCode(attempt.date) } })
  }

  watch(
    [() => route.params.mapId, () => route.params.userId, () => route.query.difficulty, () => route.query.characteristic, () => route.query.difficultyId],
    () => { if (route.name === 'score') void load() },
    { immediate: true },
  )
  watch([filters, settledRange], loadOlderMatches)
  watch(() => selected.value?.play?.endedAt, loadPlay)
  watch(() => selected.value?.play, checkUnscored)
  watch(() => categoryStore.byCode.get(category.value)?.scoreCurve?.id, async (id) => {
    curve.value = null
    if (!id) return
    const { getCurve } = await import('@/api/curves')
    const loaded = await getCurve(id).catch(() => null)
    if (id === categoryStore.byCode.get(category.value)?.scoreCurve?.id) curve.value = loaded
  }, { immediate: true })

  return {
    map, difficulty, player, level, equipped, category, loading, failed, attemptsError,
    filters, accuracyRange, filteredAttempts, filtering, filterError,
    attempts, best, selected, select, apOf, apAt,
    play, notes, playLoading, playError, section, sectionNotes, unscoredPublic,
    rivals, rival, rivalDate, rivalPlay, rivalNotes, rivalError, pairs, loadRival,
    downloadingReplay, replayError, downloadReplay,
  }
}
