<script setup lang="ts">
import type { HistoryEntry } from '../composables/useCalculator'
import { formatDisplay } from '../utils/formatDisplay'

/**
 * Painel de histórico baseado em array reativo (`HistoryEntry[]`).
 * Clicar em um item restaura o resultado no visor principal.
 */
defineProps<{
  entries: HistoryEntry[]
}>()

const emit = defineEmits<{
  select: [entry: HistoryEntry]
  clear: []
}>()
</script>

<template>
  <aside
    class="flex flex-col rounded-2xl border border-white/[0.08] bg-surface-panel/90 p-3.5"
    aria-label="Histórico de cálculos"
    data-testid="history-panel"
  >
    <div class="mb-2.5 flex items-center justify-between border-b border-white/[0.06] pb-2">
      <div class="flex items-center gap-2">
        <h2 class="text-xs font-semibold tracking-wider text-zinc-300 uppercase">Histórico</h2>
        <span
          class="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] font-medium text-zinc-300 tabular-nums"
          data-testid="history-count"
        >
          {{ entries.length }}
        </span>
      </div>

      <button
        v-if="entries.length > 0"
        type="button"
        class="rounded-lg px-2 py-1 text-xs font-medium text-red-300 transition hover:bg-red-500/15 active:scale-95"
        @click="emit('clear')"
      >
        Limpar
      </button>
    </div>

    <p v-if="entries.length === 0" class="my-auto py-8 text-center text-xs text-zinc-500">
      Nenhum cálculo realizado ainda.
    </p>

    <ul v-else class="flex max-h-60 flex-col gap-1.5 overflow-y-auto pr-1 lg:max-h-[36rem]" data-testid="history-list">
      <li v-for="entry in entries" :key="entry.id">
        <button
          type="button"
          class="group flex w-full flex-col items-end rounded-xl border border-transparent bg-white/[0.03] px-3 py-2 text-right transition hover:border-white/10 hover:bg-white/[0.07] active:scale-[0.99]"
          @click="emit('select', entry)"
        >
          <span class="flex w-full items-center justify-between gap-2 text-[11px] text-zinc-400">
            <span class="text-zinc-500">{{ entry.timestamp }}</span>
            <span class="truncate">{{ entry.expression }} =</span>
          </span>
          <span class="mt-0.5 text-lg font-medium text-white tabular-nums group-hover:text-key-operator">
            {{ formatDisplay(entry.result) }}
          </span>
        </button>
      </li>
    </ul>
  </aside>
</template>
