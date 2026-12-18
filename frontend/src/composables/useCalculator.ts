import { computed, ref } from 'vue'
import type {
  AngleMode,
  BinaryOperation,
  CalculatorApi,
  UnaryScientificOperation,
} from '../api/calculatorApi'
import { countDigits, formatDisplay } from '../utils/formatDisplay'

/** Limite de dígitos digitáveis, igual ao iPhone. */
const MAX_DIGITS = 9

/** Quantidade máxima de cálculos mantidos no array de histórico. */
const MAX_HISTORY = 50

export type CalculatorMode = 'basic' | 'scientific'
export type MathConstant = 'pi' | 'e'

export interface HistoryEntry {
  id: number
  expression: string
  result: string
  timestamp: string
}

/** Símbolos exibidos na linha de expressão do visor. */
const binarySymbols: Record<BinaryOperation, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
  power: '^',
  mod: 'mod',
}

const mathConstants: Record<MathConstant, string> = {
  pi: '3.1415926536',
  e: '2.7182818285',
}

const trigOperations = new Set<UnaryScientificOperation>(['sin', 'cos', 'tan'])

function formatUnaryExpression(op: UnaryScientificOperation, raw: string, angleMode: AngleMode): string {
  const formatted = formatDisplay(raw)
  const unit = angleMode === 'deg' ? '°' : ' rad'
  switch (op) {
    case 'sqrt':
      return `√(${formatted})`
    case 'square':
      return `(${formatted})²`
    case 'cube':
      return `(${formatted})³`
    case 'reciprocal':
      return `1/(${formatted})`
    case 'sin':
      return `sin(${formatted}${unit})`
    case 'cos':
      return `cos(${formatted}${unit})`
    case 'tan':
      return `tan(${formatted}${unit})`
    case 'ln':
      return `ln(${formatted})`
    case 'log10':
      return `log₁₀(${formatted})`
    case 'exp':
      return `e^(${formatted})`
    case 'factorial':
      return `${formatted}!`
    case 'abs':
      return `|${formatted}|`
  }
}

interface RepeatedOperation {
  operation: BinaryOperation
  operand: string
}

/**
 * Composable = função que encapsula estado reativo + lógica (a "Composition API" do Vue).
 *
 * Aqui mora a MÁQUINA DE ESTADOS da calculadora (modos padrão e científico + histórico em array).
 * Os cálculos em si ficam no back-end; recebemos a `api` por parâmetro
 * (injeção de dependência) para poder testar com uma API falsa.
 *
 * Estado:
 *  - display:          o que o usuário vê (string crua, ex.: "-12.5")
 *  - accumulator:      1º operando, guardado ao escolher um operador
 *  - pendingOperation: operador aguardando o 2º operando
 *  - awaitingOperand:  true => o próximo dígito começa um número novo
 *  - repeat:           última operação, para "=" repetido (2+3=== -> 5, 8, 11)
 *  - history:          array reativo com os cálculos concluídos (mais recente primeiro)
 *  - mode / angleMode: modo da interface (basic|scientific) e unidade angular (deg|rad)
 */
export function useCalculator(api: CalculatorApi) {
  const display = ref('0')
  const accumulator = ref<string | null>(null)
  const pendingOperation = ref<BinaryOperation | null>(null)
  const awaitingOperand = ref(false)
  const repeat = ref<RepeatedOperation | null>(null)
  const lastExpression = ref('')
  const errorMessage = ref<string | null>(null)
  const busy = ref(false)
  const mode = ref<CalculatorMode>('scientific')
  const angleMode = ref<AngleMode>('deg')
  const history = ref<HistoryEntry[]>([])
  let nextHistoryId = 1

  /** Destaca o operador ativo na UI (igual ao iOS: só enquanto aguarda o 2º número). */
  const activeOperation = computed(() => (awaitingOperand.value ? pendingOperation.value : null))
  /** Expressão exibida acima do resultado principal (ex.: "12 ÷" ou "12 ÷ 8 ="). */
  const expression = computed(() => {
    if (errorMessage.value !== null) return lastExpression.value
    if (pendingOperation.value !== null && accumulator.value !== null) {
      return `${formatDisplay(accumulator.value)} ${binarySymbols[pendingOperation.value]}`
    }
    return lastExpression.value
  })
  /** O botão alterna entre "AC" (limpa tudo) e "C" (limpa só a entrada atual). */
  const clearLabel = computed<'AC' | 'C'>(() =>
    display.value !== '0' && !awaitingOperand.value ? 'C' : 'AC',
  )
  const hasError = computed(() => errorMessage.value !== null)

  /** Registra um cálculo concluído no topo do array de histórico. */
  function recordHistory(expr: string, result: string): void {
    const now = new Date()
    const timestamp = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    const entry: HistoryEntry = {
      id: nextHistoryId++,
      expression: expr,
      result,
      timestamp,
    }
    history.value = [entry, ...history.value].slice(0, MAX_HISTORY)
  }

  function resetAll(): void {
    display.value = '0'
    accumulator.value = null
    pendingOperation.value = null
    awaitingOperand.value = false
    repeat.value = null
    lastExpression.value = ''
    errorMessage.value = null
  }

  /** Qualquer tecla após um erro recomeça do zero. */
  function recoverFromError(): void {
    if (hasError.value) resetAll()
  }

  /**
   * Executa uma chamada à API com tratamento de erro centralizado e trava anti-duplo-clique.
   * Devolve `null` em caso de falha (o erro vai para o display).
   */
  async function compute(...args: Parameters<CalculatorApi['calculate']>): Promise<string | null> {
    busy.value = true
    try {
      return await api.calculate(...args)
    } catch (error) {
      resetAll()
      display.value = 'Erro'
      errorMessage.value = error instanceof Error ? error.message : 'Erro inesperado.'
      return null
    } finally {
      busy.value = false
    }
  }

  function inputDigit(digit: string): void {
    if (busy.value) return
    recoverFromError()

    if (awaitingOperand.value) {
      // Digitar após "=" inicia um cálculo novo; após um operador, continua o atual.
      if (pendingOperation.value === null) {
        repeat.value = null
        lastExpression.value = ''
      }
      display.value = digit
      awaitingOperand.value = false
      return
    }

    if (countDigits(display.value) >= MAX_DIGITS) return
    display.value = display.value === '0' ? digit : display.value + digit
  }

  function inputDecimal(): void {
    if (busy.value) return
    recoverFromError()

    if (awaitingOperand.value) {
      if (pendingOperation.value === null) {
        repeat.value = null
        lastExpression.value = ''
      }
      display.value = '0.'
      awaitingOperand.value = false
      return
    }

    if (!display.value.includes('.')) display.value += '.'
  }

  /** Insere uma constante matemática (π ou e) no visor. */
  function inputConstant(constant: MathConstant): void {
    if (busy.value) return
    recoverFromError()

    if (pendingOperation.value === null) {
      repeat.value = null
      lastExpression.value = ''
    }
    display.value = mathConstants[constant]
    awaitingOperand.value = false
  }

  async function chooseOperation(operation: BinaryOperation): Promise<void> {
    if (busy.value) return
    recoverFromError()

    // Encadeamento: em "2 + 3 ×" resolvemos 2+3 antes de registrar o ×.
    if (pendingOperation.value !== null && accumulator.value !== null && !awaitingOperand.value) {
      const left = accumulator.value
      const right = display.value
      const op = pendingOperation.value
      const result = await compute(op, left, right)
      if (result === null) return
      recordHistory(`${formatDisplay(left)} ${binarySymbols[op]} ${formatDisplay(right)}`, result)
      display.value = result
    }

    accumulator.value = display.value
    pendingOperation.value = operation
    awaitingOperand.value = true
    repeat.value = null
  }

  async function equals(): Promise<void> {
    if (busy.value) return
    recoverFromError()

    if (pendingOperation.value !== null && accumulator.value !== null) {
      // iOS: "2 + =" usa o próprio display como 2º operando (2 + 2).
      const left = accumulator.value
      const operand = awaitingOperand.value ? left : display.value
      const op = pendingOperation.value
      const result = await compute(op, left, operand)
      if (result === null) return

      const expr = `${formatDisplay(left)} ${binarySymbols[op]} ${formatDisplay(operand)}`
      lastExpression.value = `${expr} =`
      recordHistory(expr, result)
      repeat.value = { operation: op, operand }
      display.value = result
    } else if (repeat.value !== null) {
      const left = display.value
      const { operation: op, operand } = repeat.value
      const result = await compute(op, left, operand)
      if (result === null) return

      const expr = `${formatDisplay(left)} ${binarySymbols[op]} ${formatDisplay(operand)}`
      lastExpression.value = `${expr} =`
      recordHistory(expr, result)
      display.value = result
    } else {
      return
    }

    accumulator.value = null
    pendingOperation.value = null
    awaitingOperand.value = true
  }

  async function percent(): Promise<void> {
    if (busy.value) return
    recoverFromError()

    const current = display.value
    const result = await compute('percent', current)
    if (result === null) return
    const expr = `${formatDisplay(current)}%`
    if (pendingOperation.value === null) {
      lastExpression.value = `${expr} =`
    }
    recordHistory(expr, result)
    display.value = result
    // Resultado de uma operação: o próximo dígito começa número novo, mantendo o operador pendente.
    awaitingOperand.value = pendingOperation.value === null
  }

  /** Aplica uma operação científica unária ao valor atual do visor. */
  async function applyScientific(operation: UnaryScientificOperation): Promise<void> {
    if (busy.value) return
    recoverFromError()

    const current = display.value
    const currentAngle = trigOperations.has(operation) ? angleMode.value : undefined
    const result = await compute(operation, current, undefined, currentAngle)
    if (result === null) return

    const expr = formatUnaryExpression(operation, current, angleMode.value)
    if (pendingOperation.value === null) {
      lastExpression.value = `${expr} =`
    }
    recordHistory(expr, result)
    display.value = result
    awaitingOperand.value = pendingOperation.value === null
  }

  /**
   * Inverter sinal é só manipulação de texto (sem aritmética),
   * então fica local: resposta instantânea e preserva entradas como "0." ou "5.".
   */
  function toggleSign(): void {
    if (busy.value) return
    recoverFromError()

    if (display.value === '0') return
    display.value = display.value.startsWith('-') ? display.value.slice(1) : `-${display.value}`
  }

  /** Apaga o último dígito (atalho de teclado: Backspace). */
  function backspace(): void {
    if (busy.value || awaitingOperand.value) return
    recoverFromError()

    const next = display.value.slice(0, -1)
    display.value = next === '' || next === '-' ? '0' : next
  }

  /** AC/C: "C" limpa só a entrada atual; "AC" zera tudo (preservando o histórico). */
  function clear(): void {
    if (busy.value) return
    if (clearLabel.value === 'C' && !hasError.value) {
      display.value = '0'
      return
    }
    resetAll()
  }

  function toggleMode(): void {
    mode.value = mode.value === 'scientific' ? 'basic' : 'scientific'
  }

  function toggleAngleMode(): void {
    angleMode.value = angleMode.value === 'deg' ? 'rad' : 'deg'
  }

  /** Reaproveita o resultado de um item do histórico no visor atual. */
  function restoreFromHistory(entry: HistoryEntry): void {
    if (busy.value) return
    recoverFromError()

    display.value = entry.result
    if (pendingOperation.value === null) {
      lastExpression.value = `${entry.expression} =`
      repeat.value = null
    }
    awaitingOperand.value = false
  }

  /** Esvazia o array de histórico. */
  function clearHistory(): void {
    history.value = []
  }

  return {
    // estado (somente leitura para a UI)
    display,
    expression,
    errorMessage,
    busy,
    activeOperation,
    clearLabel,
    mode,
    angleMode,
    history,
    // ações
    inputDigit,
    inputDecimal,
    inputConstant,
    chooseOperation,
    equals,
    percent,
    applyScientific,
    toggleSign,
    backspace,
    clear,
    toggleMode,
    toggleAngleMode,
    restoreFromHistory,
    clearHistory,
  }
}
