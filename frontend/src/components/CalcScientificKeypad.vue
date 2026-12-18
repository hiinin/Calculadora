<script setup lang="ts">
import type { AngleMode, BinaryOperation, UnaryScientificOperation } from '../api/calculatorApi'
import type { MathConstant } from '../composables/useCalculator'
import CalcButton from './CalcButton.vue'

/**
 * Painel de funções científicas (trigonometria, potências, logaritmos e constantes).
 * Segue o mesmo padrão do CalcKeypad: só renderiza e emite eventos para o pai.
 */
defineProps<{
  angleMode: AngleMode
  activeOperation: BinaryOperation | null
  busy?: boolean
}>()

const emit = defineEmits<{
  scientific: [operation: UnaryScientificOperation]
  operation: [operation: BinaryOperation]
  constant: [constant: MathConstant]
  toggleAngleMode: []
}>()
</script>

<template>
  <div
    class="grid grid-cols-5 gap-2 rounded-2xl border border-white/[0.06] bg-surface-panel/75 p-2.5"
    role="group"
    aria-label="Teclado científico"
  >
    <CalcButton
      variant="scientific"
      compact
      :aria-label="angleMode === 'deg' ? 'Modo graus (clique para radianos)' : 'Modo radianos (clique para graus)'"
      @click="emit('toggleAngleMode')"
    >
      <span class="text-xs font-semibold tracking-wide text-key-operator uppercase">{{ angleMode }}</span>
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Seno" :disabled="busy" @click="emit('scientific', 'sin')">
      sin
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Cosseno" :disabled="busy" @click="emit('scientific', 'cos')">
      cos
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Tangente" :disabled="busy" @click="emit('scientific', 'tan')">
      tan
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Constante Pi" :disabled="busy" @click="emit('constant', 'pi')">
      π
    </CalcButton>

    <CalcButton variant="scientific" compact aria-label="Ao quadrado" :disabled="busy" @click="emit('scientific', 'square')">
      x²
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Ao cubo" :disabled="busy" @click="emit('scientific', 'cube')">
      x³
    </CalcButton>
    <CalcButton
      variant="scientific"
      compact
      aria-label="Potência"
      :active="activeOperation === 'power'"
      :disabled="busy"
      @click="emit('operation', 'power')"
    >
      xʸ
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Raiz quadrada" :disabled="busy" @click="emit('scientific', 'sqrt')">
      √x
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Número de Euler" :disabled="busy" @click="emit('constant', 'e')">
      e
    </CalcButton>

    <CalcButton variant="scientific" compact aria-label="Logaritmo natural" :disabled="busy" @click="emit('scientific', 'ln')">
      ln
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Logaritmo base 10" :disabled="busy" @click="emit('scientific', 'log10')">
      log₁₀
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Exponencial" :disabled="busy" @click="emit('scientific', 'exp')">
      eˣ
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Inverso" :disabled="busy" @click="emit('scientific', 'reciprocal')">
      1/x
    </CalcButton>
    <CalcButton variant="scientific" compact aria-label="Fatorial" :disabled="busy" @click="emit('scientific', 'factorial')">
      x!
    </CalcButton>

    <CalcButton variant="scientific" compact aria-label="Valor absoluto" :disabled="busy" @click="emit('scientific', 'abs')">
      |x|
    </CalcButton>
    <CalcButton
      variant="scientific"
      compact
      aria-label="Resto da divisão"
      :active="activeOperation === 'mod'"
      :disabled="busy"
      @click="emit('operation', 'mod')"
    >
      mod
    </CalcButton>
  </div>
</template>
