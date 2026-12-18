<script setup lang="ts">
import { computed } from 'vue'

/**
 * Botão base da calculadora. As cores vêm das variáveis do @theme (style.css).
 * Variantes espelham o iOS: dígitos (cinza escuro), funções (cinza claro),
 * operadores (laranja) e teclas científicas (grafite fosco).
 */
type Variant = 'digit' | 'function' | 'operator' | 'scientific'

const props = withDefaults(
  defineProps<{
    variant?: Variant
    /** Operador selecionado: inverte as cores (fundo branco, texto laranja). */
    active?: boolean
    /** Ocupa 2 colunas (botão "0"). */
    wide?: boolean
    /** Estilo compacto usado nas teclas científicas. */
    compact?: boolean
    disabled?: boolean
  }>(),
  { variant: 'digit', active: false, wide: false, compact: false, disabled: false },
)

// Classes completas escritas por extenso: o Tailwind só gera CSS para strings que encontra no código,
// então NÃO monte nomes dinamicamente (ex.: `bg-${cor}`).
const variantClasses: Record<Variant, string> = {
  digit:
    'bg-key-digit text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:brightness-110 active:bg-key-digit-active',
  function:
    'bg-key-function text-black shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-105 active:bg-key-function-active',
  operator:
    'bg-key-operator text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-110 active:bg-key-operator-active',
  scientific:
    'bg-key-scientific text-zinc-100 ring-1 ring-white/5 hover:bg-[#2c2c30] active:bg-key-scientific-active',
}

const classes = computed(() => [
  variantClasses[props.variant],
  props.wide
    ? 'col-span-2 justify-start pl-[14%]'
    : props.compact
      ? 'h-11 justify-center text-sm font-medium'
      : 'aspect-square justify-center text-[clamp(1.65rem,7.5vw,2.15rem)] font-normal',
  props.active && 'bg-white! text-key-operator! ring-2 ring-key-operator/40',
])
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    :class="classes"
    class="flex cursor-pointer select-none items-center rounded-full leading-none outline-none transition-[background-color,color,transform,filter] duration-150 focus-visible:ring-2 focus-visible:ring-white/75 active:scale-[0.94] active:duration-75 disabled:cursor-wait disabled:opacity-65"
  >
    <slot />
  </button>
</template>
