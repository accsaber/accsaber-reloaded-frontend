<script setup lang="ts">
import { hashSeed, mulberry32 } from '@/utils/random'
import { computed, ref, watch } from 'vue'

type Point = [number, number]

const PALETTE = [
  'var(--accent-true-acc)',
  'var(--accent-standard-acc)',
  'var(--accent-tech-acc)',
  'var(--accent-overall)',
]
const EMPTY = 'var(--bg-overlay)'
const GAP = 0.07

const FACES: { origin: Point; u: Point; v: Point; shade: number }[] = [
  { origin: [12, 28], u: [38, -22], v: [38, 22], shade: 1 },
  { origin: [12, 28], u: [38, 22], v: [0, 44], shade: 0.78 },
  { origin: [50, 50], u: [38, -22], v: [0, 44], shade: 0.56 },
]

const props = defineProps<{ id?: string; iconUrl?: string | null }>()

const broken = ref(false)
watch(
  () => props.iconUrl,
  () => (broken.value = false),
)

function corner(face: (typeof FACES)[number], s: number, t: number): string {
  return `${face.origin[0] + face.u[0] * s + face.v[0] * t},${face.origin[1] + face.u[1] * s + face.v[1] * t}`
}

const cells = computed(() => {
  const random = props.id ? mulberry32(hashSeed(props.id)) : null
  const first = random ? Math.floor(random() * PALETTE.length) : 0
  const second = random ? (first + 1 + Math.floor(random() * (PALETTE.length - 1))) % PALETTE.length : 0
  return FACES.flatMap((face) =>
    [0, 1].flatMap((i) =>
      [0, 1].map((j) => {
        const [s0, s1, t0, t1] = [(i + GAP) / 2, (i + 1 - GAP) / 2, (j + GAP) / 2, (j + 1 - GAP) / 2]
        const roll = random ? random() : 0
        return {
          points: [corner(face, s0, t0), corner(face, s1, t0), corner(face, s1, t1), corner(face, s0, t1)].join(' '),
          fill: roll < 0.3 ? EMPTY : PALETTE[roll < 0.7 ? first : second],
          shade: face.shade,
        }
      }),
    ),
  )
})
</script>

<template>
  <img
    v-if="iconUrl && !broken"
    class="application-mark application-mark--image"
    :src="iconUrl"
    alt=""
    @error="broken = true"
  />
  <svg v-else class="application-mark" viewBox="0 0 100 100" aria-hidden="true">
    <polygon v-for="cell in cells" :key="cell.points" :points="cell.points" :fill="cell.fill" :opacity="cell.shade" />
  </svg>
</template>

<style scoped>
.application-mark {
  display: block;
  flex-shrink: 0;
  width: var(--mark-size, 40px);
  height: var(--mark-size, 40px);
}

.application-mark--image {
  object-fit: cover;
  border-radius: var(--radius-btn);
}
</style>
