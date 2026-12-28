export function randBetween(min: number, max: number, r: () => number = Math.random): number {
  return min + r() * (max - min)
}

export function shuffle<T>(source: readonly T[]): T[] {
  const list = [...source]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

export function hash01(n: number): number {
  let h = (n * 1103515245 + 12345) >>> 0
  h ^= h >>> 15
  h = (h * 2246822519) >>> 0
  return (h % 100000) / 100000
}

export function sinHash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.545
  return x - Math.floor(x)
}

export function hashSeed(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) || 1
}

export function makeRng(seed: string): () => number {
  let k = hashSeed(seed)
  return () => {
    k = (Math.imul(k, 1103515245) + 12345) & 0x7fffffff
    return (k >> 8) / 0x800000
  }
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
