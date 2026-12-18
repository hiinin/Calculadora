import { beforeEach, describe, expect, it } from 'vitest'
import { ApiError, type AngleMode, type CalculatorApi, type Operation } from '../api/calculatorApi'
import { useCalculator } from './useCalculator'

/**
 * API falsa: implementa a matemática em memória (sem rede).
 * Isso isola o teste na lógica da máquina de estados, não no back-end.
 */
const fakeApi: CalculatorApi = {
  async calculate(operation: Operation, a: string, b?: string, angleMode: AngleMode = 'deg') {
    const x = Number(a)
    const y = Number(b)
    const rad = angleMode === 'deg' ? (x * Math.PI) / 180 : x
    switch (operation) {
      case 'add':
        return String(x + y)
      case 'subtract':
        return String(x - y)
      case 'multiply':
        return String(x * y)
      case 'divide':
        if (y === 0) throw new ApiError('Não é possível dividir por zero.', 422)
        return String(x / y)
      case 'percent':
        return String(x / 100)
      case 'negate':
        return String(-x)
      case 'power':
        return String(x ** y)
      case 'mod':
        return String(x % y)
      case 'sqrt':
        if (x < 0) throw new ApiError('Não é possível calcular a raiz quadrada de número negativo.', 422)
        return String(Math.sqrt(x))
      case 'square':
        return String(x * x)
      case 'cube':
        return String(x * x * x)
      case 'reciprocal':
        if (x === 0) throw new ApiError('Não é possível dividir por zero.', 422)
        return String(1 / x)
      case 'sin':
        return String(Number(Math.sin(rad).toFixed(10)))
      case 'cos':
        return String(Number(Math.cos(rad).toFixed(10)))
      case 'tan':
        return String(Number(Math.tan(rad).toFixed(10)))
      case 'ln':
        return String(Number(Math.log(x).toFixed(10)))
      case 'log10':
        return String(Number(Math.log10(x).toFixed(10)))
      case 'exp':
        return String(Number(Math.exp(x).toFixed(10)))
      case 'factorial': {
        let acc = 1
        for (let i = 2; i <= x; i++) acc *= i
        return String(acc)
      }
      case 'abs':
        return String(Math.abs(x))
    }
  },
}

type Calc = ReturnType<typeof useCalculator>

function typeNumber(calc: Calc, text: string): void {
  for (const char of text) {
    if (char === '.') calc.inputDecimal()
    else calc.inputDigit(char)
  }
}

describe('useCalculator', () => {
  let calc: Calc

  beforeEach(() => {
    calc = useCalculator(fakeApi)
  })

  it('digita números sem zeros à esquerda', () => {
    typeNumber(calc, '007')
    expect(calc.display.value).toBe('7')
  })

  it('aceita apenas um ponto decimal', () => {
    typeNumber(calc, '1.2.3')
    expect(calc.display.value).toBe('1.23')
  })

  it('limita a 9 dígitos', () => {
    typeNumber(calc, '1234567890')
    expect(calc.display.value).toBe('123456789')
  })

  it('soma dois números', async () => {
    typeNumber(calc, '2')
    await calc.chooseOperation('add')
    typeNumber(calc, '3')
    await calc.equals()
    expect(calc.display.value).toBe('5')
  })

  it('encadeia operações: 2 + 3 × 4 = 20', async () => {
    typeNumber(calc, '2')
    await calc.chooseOperation('add')
    typeNumber(calc, '3')
    await calc.chooseOperation('multiply')
    expect(calc.display.value).toBe('5')
    typeNumber(calc, '4')
    await calc.equals()
    expect(calc.display.value).toBe('20')
  })

  it('repete a última operação com "=" consecutivos', async () => {
    typeNumber(calc, '2')
    await calc.chooseOperation('add')
    typeNumber(calc, '3')
    await calc.equals()
    await calc.equals()
    await calc.equals()
    expect(calc.display.value).toBe('11')
  })

  it('"2 + =" usa o display como 2º operando', async () => {
    typeNumber(calc, '2')
    await calc.chooseOperation('add')
    await calc.equals()
    expect(calc.display.value).toBe('4')
  })

  it('digitar após "=" inicia cálculo novo', async () => {
    typeNumber(calc, '2')
    await calc.chooseOperation('add')
    typeNumber(calc, '3')
    await calc.equals()
    typeNumber(calc, '9')
    expect(calc.display.value).toBe('9')
    await calc.equals() // sem operação pendente nem repetição: nada acontece
    expect(calc.display.value).toBe('9')
  })

  it('destaca o operador ativo apenas enquanto aguarda o 2º número', async () => {
    typeNumber(calc, '2')
    await calc.chooseOperation('divide')
    expect(calc.activeOperation.value).toBe('divide')
    typeNumber(calc, '1')
    expect(calc.activeOperation.value).toBeNull()
  })

  it('trocar o operador antes do 2º número só substitui o operador', async () => {
    typeNumber(calc, '8')
    await calc.chooseOperation('add')
    await calc.chooseOperation('subtract')
    typeNumber(calc, '3')
    await calc.equals()
    expect(calc.display.value).toBe('5')
  })

  it('divisão por zero mostra erro e recomeça na próxima tecla', async () => {
    typeNumber(calc, '5')
    await calc.chooseOperation('divide')
    typeNumber(calc, '0')
    await calc.equals()

    expect(calc.display.value).toBe('Erro')
    expect(calc.errorMessage.value).toBe('Não é possível dividir por zero.')

    typeNumber(calc, '7')
    expect(calc.display.value).toBe('7')
    expect(calc.errorMessage.value).toBeNull()
  })

  it('percent divide por 100', async () => {
    typeNumber(calc, '50')
    await calc.percent()
    expect(calc.display.value).toBe('0.5')
  })

  it('inverte o sinal sem tocar no zero', () => {
    calc.toggleSign()
    expect(calc.display.value).toBe('0')
    typeNumber(calc, '5')
    calc.toggleSign()
    expect(calc.display.value).toBe('-5')
    calc.toggleSign()
    expect(calc.display.value).toBe('5')
  })

  it('backspace apaga o último dígito e volta a 0', () => {
    typeNumber(calc, '12')
    calc.backspace()
    expect(calc.display.value).toBe('1')
    calc.backspace()
    expect(calc.display.value).toBe('0')
  })

  it('alterna entre C e AC', async () => {
    expect(calc.clearLabel.value).toBe('AC')
    typeNumber(calc, '5')
    expect(calc.clearLabel.value).toBe('C')

    await calc.chooseOperation('add')
    typeNumber(calc, '7')
    calc.clear() // C: limpa só a entrada atual
    expect(calc.display.value).toBe('0')
    expect(calc.clearLabel.value).toBe('AC')

    calc.clear() // AC: zera tudo
    typeNumber(calc, '1')
    await calc.equals()
    expect(calc.display.value).toBe('1')
  })

  it('exibe a expressão pendente e a expressão finalizada no visor', async () => {
    typeNumber(calc, '12')
    await calc.chooseOperation('divide')
    expect(calc.expression.value).toBe('12 ÷')

    typeNumber(calc, '4')
    await calc.equals()
    expect(calc.expression.value).toBe('12 ÷ 4 =')

    typeNumber(calc, '9')
    expect(calc.expression.value).toBe('')
  })

  it('executa operações científicas unárias e binárias respeitando deg/rad', async () => {
    typeNumber(calc, '81')
    await calc.applyScientific('sqrt')
    expect(calc.display.value).toBe('9')
    expect(calc.expression.value).toBe('√(81) =')

    typeNumber(calc, '2')
    await calc.chooseOperation('power')
    typeNumber(calc, '8')
    await calc.equals()
    expect(calc.display.value).toBe('256')
    expect(calc.expression.value).toBe('2 ^ 8 =')

    typeNumber(calc, '30')
    await calc.applyScientific('sin')
    expect(calc.display.value).toBe('0.5')

    calc.toggleAngleMode()
    expect(calc.angleMode.value).toBe('rad')
    typeNumber(calc, '0')
    await calc.applyScientific('cos')
    expect(calc.display.value).toBe('1')
  })

  it('insere constantes matemáticas (π e e)', () => {
    calc.inputConstant('pi')
    expect(calc.display.value).toBe('3.1415926536')
    calc.inputConstant('e')
    expect(calc.display.value).toBe('2.7182818285')
  })

  it('registra cálculos no array de histórico, permite restaurar e limpar', async () => {
    expect(calc.history.value).toEqual([])

    typeNumber(calc, '5')
    await calc.applyScientific('factorial')
    typeNumber(calc, '10')
    await calc.chooseOperation('add')
    typeNumber(calc, '2')
    await calc.equals()

    expect(calc.history.value).toHaveLength(2)
    expect(calc.history.value[0]).toMatchObject({ expression: '10 + 2', result: '12' })
    expect(calc.history.value[1]).toMatchObject({ expression: '5!', result: '120' })

    // Restaura o item mais antigo no visor
    calc.restoreFromHistory(calc.history.value[1])
    expect(calc.display.value).toBe('120')

    calc.clearHistory()
    expect(calc.history.value).toEqual([])
  })
})
