<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col">
    <TopBar
      mode="Daily"
      :round="store.current + 1"
      :total="store.puzzles.length"
      :score="store.score"
      :answered="store.answered"
    />

    <main class="flex flex-1 flex-col gap-6 px-4 py-6">
      <p v-if="store.phase === 'loading'" class="m-auto text-muted-foreground">Crunching today's numbers…</p>

      <SummaryCard
        v-else-if="store.phase === 'complete'"
        :date="store.date"
        :score="store.score"
        :total="store.puzzles.length"
        :breakdown="store.breakdown"
        :rounds="summaryRounds"
        :elapsed-ms="store.elapsedMs"
        :streak="store.streak"
        @share="share"
      />

      <template v-else-if="store.puzzle">
        <ChallengeCard :puzzle="store.puzzle" />

        <AnswerSlots
          :digits="slotDigits"
          :selected="store.board.selected"
          :state="store.phase === 'playing' ? 'playing' : store.result?.isValid ? 'correct' : 'wrong'"
          :targeting="store.board.selectedTile !== null"
          :lifted="lifted('slot')"
          :hover="drag.hover.value?.kind === 'slot' ? drag.hover.value.index : null"
          :shake="store.nudge"
          @tap="(i) => drag.wasDrag() || store.tapSlotAt(i)"
          @press="(e, i) => drag.onPointerDown(e, { kind: 'slot', index: i, digit: slotDigits[i]! })"
        />

        <template v-if="store.phase === 'playing'">
          <p class="-mt-3 h-5 text-center text-sm" :class="store.nudge ? 'text-wrong' : 'text-muted-foreground'">
            {{ store.nudge?.text ?? hint }}
          </p>
          <DigitTray
            v-if="store.puzzle.variant !== 'unfactor'"
            :tiles="store.puzzle.tiles"
            :used="used"
            :selected="store.board.selectedTile"
            :hover="drag.hover.value?.kind === 'tray'"
            :lifted="lifted('tile')"
            @tap="(i) => drag.wasDrag() || store.tapTile(i)"
            @press="(e, i) => drag.onPointerDown(e, { kind: 'tile', index: i, digit: store.puzzle!.tiles[i]! })"
          />
          <RuleCard :text="ruleText" :open="store.ruleOpen" @toggle="store.toggleRule" />
          <div class="mt-auto grid grid-cols-2 gap-2">
            <Button variant="outline" size="lg" @click="store.reset">Reset</Button>
            <Button size="lg" @click="store.submit">Submit</Button>
          </div>
        </template>

        <FeedbackPanel
          v-else-if="store.result"
          :puzzle="store.puzzle"
          :result="store.result"
          :is-last="store.current === store.puzzles.length - 1"
          @next="store.next"
        />
      </template>
    </main>

    <!-- The tile under the finger while dragging -->
    <div
      v-if="drag.ghost.value"
      class="pointer-events-none fixed z-50 flex size-14 -translate-x-1/2 -translate-y-1/2 scale-110 items-center justify-center rounded-xl border-2 border-primary bg-secondary font-mono text-3xl font-bold shadow-xl shadow-black/50 sm:size-16"
      :style="{ left: `${drag.ghost.value.x}px`, top: `${drag.ghost.value.y}px` }"
      aria-hidden="true"
    >
      {{ drag.ghost.value.source.digit }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import AnswerSlots from '@/components/AnswerSlots.vue'
import ChallengeCard from '@/components/ChallengeCard.vue'
import DigitTray from '@/components/DigitTray.vue'
import FeedbackPanel from '@/components/FeedbackPanel.vue'
import RuleCard from '@/components/RuleCard.vue'
import SummaryCard from '@/components/SummaryCard.vue'
import TopBar from '@/components/TopBar.vue'
import { Button } from '@/components/ui/button'
import { boardDigits, usedTiles } from '@/engine/board'
import { CATEGORIES } from '@/engine/categories'
import { useTileDrag } from '@/composables/useTileDrag'
import { shareResult } from '@/services/sharing'
import { useDailyStore } from '@/stores/daily'

const store = useDailyStore()
const drag = useTileDrag(store.drop)
/** Index of the tile or slot being dragged, to dim it. */
const lifted = (kind: 'tile' | 'slot') => (drag.ghost.value?.source.kind === kind ? drag.ghost.value.source.index : null)

const used = computed(() => usedTiles(store.board))

/** Placed tiles while playing; the submitted answer once revealed. */
const slotDigits = computed(() => {
  const p = store.puzzle
  if (!p) return []
  if (store.record) return store.record.digits
  return store.board.slots.map((t) => (t === null ? null : p.tiles[t]!))
})

const hint = computed(() => {
  const p = store.puzzle
  if (!p) return ''
  if (p.variant === 'unfactor') return 'Tap or drag two tiles to swap them. One swap only.'
  const tile = store.board.selectedTile
  if (tile !== null) return `Now tap a slot for the ${p.tiles[tile]}`
  const placed = boardDigits(p, store.board).length
  return placed === 0 ? 'Tap a tile, then a slot. Or drag it there.' : 'Tap a placed tile to send it back'
})

const ruleText = computed(() => {
  const p = store.puzzle
  return p ? CATEGORIES[p.category].rule(p.params, p.variant) : ''
})

const summaryRounds = computed(() =>
  store.puzzles.map((p, i) => {
    const r = store.results[i]
    return { name: CATEGORIES[p.category].name, answer: r ? r.digits.join('') : '—', correct: !!r?.correct }
  }),
)

async function share() {
  const outcome = await shareResult(store.date, store.results.map((r) => !!r?.correct))
  if (outcome === 'copied') toast.success('Result copied')
  else if (outcome === 'error') toast.error('Could not copy the result')
}

function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (/^[0-9]$/.test(e.key)) store.typeDigit(Number(e.key))
  else if (e.key === 'Backspace') store.backspace()
  else if (e.key === 'Enter') {
    // Ours, not a focused button's click: otherwise Enter would act twice
    e.preventDefault()
    if (store.phase === 'playing') store.submit()
    else if (store.phase === 'revealed') store.next()
  }
}

onMounted(() => {
  void store.init()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
