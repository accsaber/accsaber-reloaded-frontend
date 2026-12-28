import { prefersReducedMotion } from '@/composables/useReducedMotion'
import { observeSize } from '@/utils/observe'
import { cssToken, tokenMs } from '@/utils/themeTokens'
import { watch, type Ref } from 'vue'

export function useSmoothHeight(body: Ref<HTMLElement | null>, content: Ref<HTMLElement | null>) {
  watch(content, (inner, _, onCleanup) => {
    const outer = body.value
    if (!inner || !outer) return
    let height = 0
    let resize: Animation | null = null
    const isRunning = () => resize?.playState === 'running'

    const stops = [
      observeSize(inner, () => {
        const running = isRunning()
        const from = running ? outer.offsetHeight : height
        resize?.cancel()
        height = outer.offsetHeight
        if (!from || from === height || prefersReducedMotion()) return
        resize = outer.animate(
          { height: [`${from}px`, `${height}px`], overflowY: ['hidden', 'hidden'] },
          { duration: tokenMs('--dur-enter'), easing: cssToken(running ? '--ease-out' : '--ease-in-out') },
        )
      }),
      observeSize(outer, () => {
        if (!isRunning()) height = outer.offsetHeight
      }),
    ]
    onCleanup(() => stops.forEach((stop) => stop()))
  })
}
