<?php

declare(strict_types=1);

namespace App\Domain;

use App\Domain\Exception\CalculationException;
use Brick\Math\BigDecimal;
use Brick\Math\BigInteger;
use Brick\Math\Exception\MathException;
use Brick\Math\RoundingMode;

/**
 * Núcleo da calculadora.
 *
 * Usa brick/math (BigDecimal) em vez de float nas operações aritméticas exatas:
 * assim 0.1 + 0.2 = 0.3 sem erros de ponto flutuante (0.30000000000000004).
 * Nas funções transcendentais (sen, cos, log, raiz, potência) normaliza o resultado
 * para evitar ruído numérico (ex.: sen(180°) = 0).
 * Classe pura: não conhece HTTP, JSON nem framework -> fácil de testar.
 */
final class Calculator
{
    /** Casas decimais máximas em divisões e funções científicas. */
    private const SCALE = 10;

    /** Limiar abaixo do qual um float residual de trigonometria é tratado como zero. */
    private const EPSILON = 1e-12;

    /**
     * @param string      $a         primeiro operando (string preserva a precisão)
     * @param string|null $b         segundo operando (só para operações binárias)
     * @param string      $angleMode modo angular para funções trigonométricas ("deg" ou "rad")
     * @return string resultado sem zeros à direita
     */
    public function calculate(Operation $operation, string $a, ?string $b = null, string $angleMode = 'deg'): string
    {
        if ($angleMode !== 'deg' && $angleMode !== 'rad') {
            throw CalculationException::invalidAngleMode($angleMode);
        }

        $left = $this->parse($a);
        $right = null;

        if ($operation->isBinary()) {
            if ($b === null) {
                throw CalculationException::missingOperand($operation->value);
            }
            $right = $this->parse($b);
        }

        return match ($operation) {
            Operation::Add => $this->format($left->plus($right)),
            Operation::Subtract => $this->format($left->minus($right)),
            Operation::Multiply => $this->format($left->multipliedBy($right)),
            Operation::Divide => $this->format($this->divide($left, $right)),
            Operation::Percent => $this->format($left->dividedBy(100, self::SCALE, RoundingMode::HalfUp)),
            Operation::Negate => $this->format($left->negated()),
            Operation::Abs => $this->format($left->abs()),
            Operation::Square => $this->format($left->multipliedBy($left)),
            Operation::Cube => $this->format($left->multipliedBy($left)->multipliedBy($left)),
            Operation::Reciprocal => $this->format($this->divide(BigDecimal::one(), $left)),
            Operation::Mod => $this->format($this->modulo($left, $right)),
            Operation::Power => $this->power($left, $right),
            Operation::Sqrt => $this->sqrt($left),
            Operation::Sin => $this->trig($left, $angleMode, 'sin'),
            Operation::Cos => $this->trig($left, $angleMode, 'cos'),
            Operation::Tan => $this->trig($left, $angleMode, 'tan'),
            Operation::Ln => $this->logarithm($left, false),
            Operation::Log10 => $this->logarithm($left, true),
            Operation::Exp => $this->formatFloat(exp($left->toFloat())),
            Operation::Factorial => $this->factorial($left),
        };
    }

    private function divide(BigDecimal $left, BigDecimal $right): BigDecimal
    {
        if ($right->isZero()) {
            throw CalculationException::divisionByZero();
        }

        return $left->dividedBy($right, self::SCALE, RoundingMode::HalfUp);
    }

    private function modulo(BigDecimal $left, BigDecimal $right): BigDecimal
    {
        if ($right->isZero()) {
            throw CalculationException::divisionByZero();
        }

        return $left->remainder($right);
    }

    private function power(BigDecimal $base, BigDecimal $exponent): string
    {
        $b = $base->toFloat();
        $e = $exponent->toFloat();

        if ($base->isZero() && $exponent->isNegative()) {
            throw CalculationException::invalidDomain('Zero não pode ser elevado a expoente negativo.');
        }

        if ($base->isNegative() && !$this->isInteger($exponent)) {
            throw CalculationException::invalidDomain('Base negativa exige expoente inteiro.');
        }

        return $this->formatFloat($b ** $e);
    }

    private function sqrt(BigDecimal $value): string
    {
        if ($value->isNegative()) {
            throw CalculationException::invalidDomain('Não é possível calcular a raiz quadrada de número negativo.');
        }

        return $this->formatFloat(sqrt($value->toFloat()));
    }

    private function trig(BigDecimal $value, string $angleMode, string $fn): string
    {
        $input = $value->toFloat();
        $radians = $angleMode === 'deg' ? deg2rad($input) : $input;

        if ($fn === 'tan' && $angleMode === 'deg') {
            $normalized = fmod(abs($input), 180.0);
            if (abs($normalized - 90.0) < self::EPSILON) {
                throw CalculationException::invalidDomain('Tangente indefinida para este ângulo.');
            }
        }

        $raw = match ($fn) {
            'sin' => sin($radians),
            'cos' => cos($radians),
            'tan' => tan($radians),
        };

        if (abs($raw) < self::EPSILON) {
            $raw = 0.0;
        }

        return $this->formatFloat($raw);
    }

    private function logarithm(BigDecimal $value, bool $base10): string
    {
        if ($value->isNegativeOrZero()) {
            throw CalculationException::invalidDomain('Logaritmo exige um número maior que zero.');
        }

        $f = $value->toFloat();

        return $this->formatFloat($base10 ? log10($f) : log($f));
    }

    private function factorial(BigDecimal $value): string
    {
        if ($value->isNegative() || !$this->isInteger($value)) {
            throw CalculationException::invalidDomain('Fatorial exige um número inteiro não negativo.');
        }

        $n = (int) $value->toScale(0)->toInt();
        if ($n > 170) {
            throw CalculationException::overflow();
        }

        if ($n <= 20) {
            $acc = BigInteger::one();
            for ($i = 2; $i <= $n; $i++) {
                $acc = $acc->multipliedBy($i);
            }

            return (string) $acc;
        }

        $acc = 1.0;
        for ($i = 2; $i <= $n; $i++) {
            $acc *= $i;
        }

        return $this->formatFloat($acc);
    }

    private function isInteger(BigDecimal $value): bool
    {
        return $value->strippedOfTrailingZeros()->getScale() <= 0;
    }

    private function parse(string $value): BigDecimal
    {
        try {
            return BigDecimal::of(trim($value));
        } catch (MathException) {
            throw CalculationException::invalidNumber($value);
        }
    }

    /** Formata resultados de ponto flutuante (científicos) sem ruído numérico. */
    private function formatFloat(float $value): string
    {
        if (!is_finite($value)) {
            throw CalculationException::overflow();
        }

        if ($value == 0.0) {
            return '0';
        }

        // Valores muito grandes ou muito pequenos usam notação científica compacta.
        if (abs($value) >= 1e12 || abs($value) < 1e-9) {
            return sprintf('%.10g', $value);
        }

        $rounded = round($value, self::SCALE);
        $formatted = number_format($rounded, self::SCALE, '.', '');
        $trimmed = rtrim(rtrim($formatted, '0'), '.');

        return $trimmed === '-0' ? '0' : $trimmed;
    }

    /** Remove zeros desnecessários: "2.5000000000" -> "2.5"; "-0" -> "0". */
    private function format(BigDecimal $number): string
    {
        $stripped = $number->strippedOfTrailingZeros();

        // Escala negativa (ex.: 100 -> 1E+2) viraria notação científica; normalizamos.
        if ($stripped->getScale() < 0) {
            $stripped = $stripped->toScale(0);
        }

        $text = (string) $stripped;

        return $text === '-0' ? '0' : $text;
    }
}
