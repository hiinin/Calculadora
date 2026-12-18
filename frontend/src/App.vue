<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { createCalculatorApi, type BinaryOperation } from './api/calculatorApi'
import CalcDisplay from './components/CalcDisplay.vue'
import CalcKeypad from './components/CalcKeypad.vue'
import { useCalculator } from './composables/useCalculator'

// VITE_API_URL é opcional: vazio => usa o proxy do Vite em dev ("/api" -> PHP).
const api = createCalculatorApi(import.meta.env.VITE_API_URL ?? '')
const calc = useCalculator(api)

const operatorKeys: Record<string, BinaryOperation> = {
  '+': 'add',
  '-': 'subtract',
  '*': 'multiply',
  x: 'multiply',
  '/': 'divide',
}

/** Atalhos de teclado: dígitos, + - * /, Enter ou =, Backspace, Esc, vírgula/ponto, %. */
function onKeydown(event: KeyboardEvent): void {
  if (event.ctrlKey || event.metaKey || event.altKey) return

  const { key } = event
  if (/^[0-9]$/.test(key)) calc.inputDigit(key)
  else if (key in operatorKeys) calc.chooseOperation(operatorKeys[key])
  else if (key === ',' || key === '.') calc.inputDecimal()
  else if (key === 'Enter' || key === '=') calc.equals()
  else if (key === 'Backspace') calc.backspace()
  else if (key === 'Escape' || key.toLowerCase() === 'c') calc.clear()
  else if (key === '%') calc.percent()
  else return

  // Evita que Enter "clique" no botão focado e que "/" abra a busca rápida do Firefox.
  event.preventDefault()
}

// Registrar/remover listeners global no ciclo de vida evita vazamento de memória.
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <main class="flex min-h-full items-center justify-center bg-[radial-gradient(ellipse_at_top,#232329_0%,#09090b_55%,#000_100%)] p-4">
    <div class="flex h-[min(100dvh-2rem,52rem)] w-full max-w-sm flex-col justify-between gap-3 rounded-[2.5rem] border border-white/10 bg-surface-shell/95 p-5 shadow-[0_32px_90px_-20px_rgba(255,159,10,0.22),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
      <header class="flex items-center justify-between px-1">
        <div class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full bg-key-operator shadow-[0_0_8px_rgba(255,159,10,0.8)]" aria-hidden="true" />
          <h1 class="text-xs font-medium tracking-wider text-zinc-400 uppercase">Calculadora</h1>
        </div>
        <button
          type="button"
          class="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.12] hover:text-white active:scale-95 disabled:opacity-40"
          aria-label="Apagar último dígito"
          :disabled="calc.busy.value"
          @click="calc.backspace()"
        >
          ⌫
        </button>
      </header>

      <CalcDisplay
        class="min-h-0 flex-1"
        :value="calc.display.value"
        :expression="calc.expression.value"
        :error="calc.errorMessage.value"
        :busy="calc.busy.value"
      />

      <CalcKeypad
        :clear-label="calc.clearLabel.value"
        :active-operation="calc.activeOperation.value"
        :busy="calc.busy.value"
        @digit="calc.inputDigit"
        @decimal="calc.inputDecimal"
        @operation="calc.chooseOperation"
        @equals="calc.equals"
        @clear="calc.clear"
        @toggle-sign="calc.toggleSign"
        @percent="calc.percent"
      />

      <div class="mx-auto mt-1 h-1 w-28 rounded-full bg-white/15" aria-hidden="true" />
    </div>
  </main>
</template>
