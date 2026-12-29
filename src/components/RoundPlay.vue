<template>
  <template v-if="game.puzzle">
    <ChallengeCard :puzzle="game.puzzle" />

    <AnswerSlots
      :digits="slotDigits"
      :selected="game.board.selected"
      :state="playing ? 'playing' : game.record?.correct ? 'correct' : 'wrong'"
      :targeting="game.board.selectedTile !== null"
      :lifted="lifted('slot')"
      :locked="game.puzzle.given?.slot ?? null"
      :hover="drag.hover.value?.kind === 'slot' ? drag.hover.value.index : null"
      :shake="game.nudge"
      @tap="(i) => drag.wasDrag() || game.tapSlotAt(i)"
      @press="(e, i) => drag.onPointerDown(e, { kind: 'slot', index: i, digit: slotDigits[i]! })"
    />

    <template v-if="playing">
      <p class="-mt-3 h-5 text-center text-sm" :class="game.nudge ? 'text-wrong' : 'text-muted-foreground'">
        {{ game.nudge?.text ?? hint }}
      </p>
      <DigitTray
        v-if="game.puzzle.variant !== 'unfactor'"
        :tiles="game.puzzle.tiles"
        :used="used"
        :selected="game.board.selectedTile"
        :hover="drag.hover.value?.kind === 'tray'"
        :lifted="lifted('tile')"
        @tap="(i) => drag.wasDrag() || game.tapTile(i)"
        @press="(e, i) => drag.onPointerDown(e, { kind: 'tile', index: i, digit: game.puzzle!.tiles[i]! })"
      />
      <RuleCard :text="ruleText" :open="game.ruleOpen" @toggle="game.toggleRule" />
      <div class="mt-auto grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" @click="game.reset">Reset</Button>
        <Button size="lg" @click="game.submit">Submit</Button>
      </div>
    </template>

    <FeedbackPanel
      v-else-if="game.record"
      :puzzle="game.puzzle"
      :result="game.result"
      :rule-text="ruleText"
      :next-label="nextLabel"
      @next="game.next"
    />
  </template>

  <!-- The tile under the finger while dragging -->
  <div
    v-if="drag.ghost.value"
    class="pointer-events-none fixed z-50 flex size-14 -translate-x-1/2 -translate-y-1/2 scale-110 items-center justify-center rounded-xl border-2 border-primary bg-secondary font-mono text-3xl font-bold shadow-xl shadow-black/50 sm:size-16"
    :style="{ left: `${drag.ghost.value.x}px`, top: `${drag.ghost.value.y}px` }"
    aria-hidden="true"
  >
    {{ drag.ghost.value.source.digit }}
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import AnswerSlots from '@/components/AnswerSlots.vue'
import ChallengeCard from '@/components/ChallengeCard.vue'
import DigitTray from '@/components/DigitTray.vue'
import FeedbackPanel from '@/components/FeedbackPanel.vue'
import RuleCard from '@/components/RuleCard.vue'
import { Button } from '@/components/ui/button'
import { useTileDrag } from '@/composables/useTileDrag'
import { boardDigits, usedTiles } from '@/engine/board'
import { CATEGORIES } from '@/engine/categories'
import { givenOf } from '@/engine/types'
import type { RoundState } from '@/stores/round'

const props = defineProps<{ game: RoundState; nextLabel: string }>()

const playing = computed(() => props.game.phase === 'playing')
const drag = useTileDrag((source, target) => props.game.drop(source, target))
/** Index of the tile or slot being dragged, to dim it. */
const lifted = (kind: 'tile' | 'slot') =>
  drag.ghost.value?.source.kind === kind ? drag.ghost.value.source.index : null

const used = computed(() => usedTiles(props.game.board))

/** Placed tiles while playing; the locked answer afterwards (padded if time ran out). */
const slotDigits = computed<(number | null)[]>(() => {
  const p = props.game.puzzle
  if (!p) return []
  const rec = props.game.record
  if (rec) return Array.from({ length: p.length }, (_, i) => rec.digits[i] ?? null)
  return props.game.board.slots.map((t) => (t === null ? null : p.tiles[t]!))
})

const hint = computed(() => {
  const p = props.game.puzzle
  if (!p) return ''
  if (p.variant === 'unfactor') return 'Tap or drag two tiles to swap them. One swap only.'
  const tile = props.game.board.selectedTile
  if (tile !== null) return `Now tap a slot for the ${p.tiles[tile]}`
  const placed = boardDigits(p, props.game.board).length
  return placed === 0 ? 'Tap a tile, then a slot. Or drag it there.' : 'Tap a placed tile to send it back'
})

const ruleText = computed(() => {
  const p = props.game.puzzle
  return p ? CATEGORIES[p.category].rule(p.params, p.variant, givenOf(p)) : ''
})

function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (/^[0-9]$/.test(e.key)) props.game.typeDigit(Number(e.key))
  else if (e.key === 'Backspace') props.game.backspace()
  else if (e.key === 'Enter') {
    // Ours, not a focused button's click: otherwise Enter would act twice
    e.preventDefault()
    if (props.game.phase === 'playing') props.game.submit()
    else if (props.game.phase === 'revealed') props.game.next()
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
