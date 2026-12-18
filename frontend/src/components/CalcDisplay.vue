<script setup lang="ts">
import { computed } from 'vue'
import { formatDisplay } from '../utils/formatDisplay'

const props = defineProps<{
  /** String crua do display (ex.: "-1234.5"). A formatação é feita aqui. */
  value: string
  /** Expressão secundária exibida acima do valor principal (ex.: "12 ÷ 8 ="). */
  expression?: string
  /** Mensagem de erro da API (exibida em destaque acima do valor). */
  error?: string | null
  /** Indica requisição em andamento à API. */
  busy?: boolean
}>()

const text = computed(() => (props.error ? props.value : formatDisplay(props.value)))

/**
 * Reduz a fonte conforme o tamanho do número, para nunca estourar a tela
 * (o iOS faz o mesmo). Valores em `rem` escalam com a preferência do usuário.
 */
const sizeClass = computed(() => {
  const length = text.value.length
  if (length <= 6) return 'text-[clamp(3.75rem,20vw,5.25rem)]'
  if (length <= 9) return 'text-[clamp(3rem,16vw,4.25rem)]'
  if (length <= 12) return 'text-[clamp(2.25rem,12vw,3.25rem)]'
  return 'text-[clamp(1.65rem,8vw,2.25rem)]'
})
</script>

<template>
  <section
    class="flex flex-col items-end justify-end gap-1 rounded-2xl bg-gradient-to-b from-white/[0.03] to-transparent px-3 pt-3 pb-2"
    aria-label="Visor"
  >
    <p
      v-if="error"
      class="mb-1 max-w-full truncate rounded-xl border border-red-500/30 bg-red-500/15 px-3 py-1 text-xs font-medium text-red-300"
      role="alert"
    >
      {{ error }}
    </p>
    <p
      v-else
      class="min-h-6 max-w-full truncate text-right text-base font-normal tracking-tight text-zinc-400 tabular-nums"
      data-testid="expression"
    >
      {{ expression || '\u00A0' }}
    </p>
    <output
      class="block max-w-full overflow-hidden whitespace-nowrap font-light leading-none tracking-tight tabular-nums transition-[font-size,opacity] duration-150"
      :class="[sizeClass, busy && 'opacity-60']"
      aria-live="polite"
      data-testid="display"
    >
      {{ text }}
    </output>
  </section>
</template>
