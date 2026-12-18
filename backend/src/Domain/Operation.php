<?php

declare(strict_types=1);

namespace App\Domain;

/**
 * Operações suportadas pela calculadora.
 *
 * Um "backed enum" (PHP 8.1+) garante que só valores válidos existam,
 * eliminando "strings mágicas" espalhadas pelo código.
 */
enum Operation: string
{
    case Add = 'add';
    case Subtract = 'subtract';
    case Multiply = 'multiply';
    case Divide = 'divide';
    case Percent = 'percent';
    case Negate = 'negate';

    // Operações científicas
    case Power = 'power';
    case Mod = 'mod';
    case Sqrt = 'sqrt';
    case Square = 'square';
    case Cube = 'cube';
    case Reciprocal = 'reciprocal';
    case Sin = 'sin';
    case Cos = 'cos';
    case Tan = 'tan';
    case Ln = 'ln';
    case Log10 = 'log10';
    case Exp = 'exp';
    case Factorial = 'factorial';
    case Abs = 'abs';

    /** Operações que precisam de dois operandos. */
    public function isBinary(): bool
    {
        return match ($this) {
            self::Add, self::Subtract, self::Multiply, self::Divide, self::Power, self::Mod => true,
            default => false,
        };
    }

    /** Indica se a operação pertence ao conjunto científico. */
    public function isScientific(): bool
    {
        return match ($this) {
            self::Add, self::Subtract, self::Multiply, self::Divide, self::Percent, self::Negate => false,
            default => true,
        };
    }
}
