<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col">
    <TopBar>
      <template v-if="store.run && store.phase !== 'complete'">
        <template v-if="store.run.marathon">
          <StatBox label="Streak"><NumberFlow :value="store.streak" /></StatBox>
          <StatBox label="Best">{{ store.best }}</StatBox>
        </template>
        <template v-else>
          <StatBox label="Round">{{ store.current + 1 }} / {{ PRACTICE_SET_SIZE }}</StatBox>
          <StatBox label="Score"><NumberFlow :value="store.score" /> / {{ store.answered }}</StatBox>
        </template>
      </template>
    </TopBar>

    <main class="flex flex-1 flex-col gap-6 px-4 py-6">
      <PracticeSetup
        v-if="store.phase === 'setup'"
        v-model:settings="store.settings"
        :stats="store.stats"
        @start="store.start"
      />

      <PracticeSummary
        v-else-if="store.phase === 'complete' && store.run"
        :marathon="store.run.marathon"
        :hard="store.run.hard"
        :score="store.score"
        :total="store.puzzles.length"
        :best-before="store.bestBefore"
        :breakdown="store.breakdown"
        :elapsed-ms="store.elapsedMs"
        @again="store.start"
        @options="store.leave"
      />

      <template v-else>
        <div class="-mb-3 -mt-2 flex items-center justify-between">
          <TimerRing v-if="store.run?.timed" :time-left-ms="store.timeLeftMs" :total-ms="TIME_LIMIT_MS" />
          <span v-else />
          <Button variant="ghost" size="sm" @click="store.quit">
            {{ store.run?.marathon && store.answered ? 'End run' : 'Quit' }}
          </Button>
        </div>
        <RoundPlay
          :game="store"
          :next-label="store.isLastRound ? 'See your results' : 'Next puzzle'"
        />
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import NumberFlow from '@number-flow/vue'
import { onBeforeUnmount } from 'vue'
import PracticeSetup from '@/components/PracticeSetup.vue'
import PracticeSummary from '@/components/PracticeSummary.vue'
import RoundPlay from '@/components/RoundPlay.vue'
import StatBox from '@/components/StatBox.vue'
import TimerRing from '@/components/TimerRing.vue'
import TopBar from '@/components/TopBar.vue'
import { Button } from '@/components/ui/button'
import { PRACTICE_SET_SIZE } from '@/engine/generator'
import { TIME_LIMIT_MS, usePracticeStore } from '@/stores/practice'

const store = usePracticeStore()

// Leaving Practice abandons the run (and stops its clock)
onBeforeUnmount(() => store.leave())
</script>
