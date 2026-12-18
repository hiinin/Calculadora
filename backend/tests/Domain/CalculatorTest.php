<?php

declare(strict_types=1);

namespace Tests\Domain;

use App\Domain\Calculator;
use App\Domain\Exception\CalculationException;
use App\Domain\Operation;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class CalculatorTest extends TestCase
{
    private Calculator $calculator;

    protected function setUp(): void
    {
        $this->calculator = new Calculator();
    }

    /** @return iterable<string, array{Operation, string, ?string, string}> */
    public static function validCases(): iterable
    {
        yield 'soma' => [Operation::Add, '2', '3', '5'];
        yield 'soma sem erro de float' => [Operation::Add, '0.1', '0.2', '0.3'];
        yield 'subtração negativa' => [Operation::Subtract, '2', '5', '-3'];
        yield 'multiplicação' => [Operation::Multiply, '1.5', '4', '6'];
        yield 'divisão exata' => [Operation::Divide, '10', '4', '2.5'];
        yield 'divisão com dízima' => [Operation::Divide, '1', '3', '0.3333333333'];
        yield 'porcentagem' => [Operation::Percent, '50', null, '0.5'];
        yield 'inverter sinal' => [Operation::Negate, '7', null, '-7'];
        yield 'inverter zero' => [Operation::Negate, '0', null, '0'];
        yield 'inteiro com zeros à direita' => [Operation::Multiply, '50', '2', '100'];
        yield 'potência' => [Operation::Power, '2', '10', '1024'];
        yield 'módulo' => [Operation::Mod, '10', '3', '1'];
        yield 'raiz quadrada' => [Operation::Sqrt, '81', null, '9'];
        yield 'quadrado' => [Operation::Square, '-4', null, '16'];
        yield 'cubo' => [Operation::Cube, '3', null, '27'];
        yield 'inverso' => [Operation::Reciprocal, '4', null, '0.25'];
        yield 'seno 30 graus' => [Operation::Sin, '30', null, '0.5'];
        yield 'seno 180 graus (sem ruído)' => [Operation::Sin, '180', null, '0'];
        yield 'cosseno 90 graus (sem ruído)' => [Operation::Cos, '90', null, '0'];
        yield 'tangente 45 graus' => [Operation::Tan, '45', null, '1'];
        yield 'log10 de 1000' => [Operation::Log10, '1000', null, '3'];
        yield 'ln de 1' => [Operation::Ln, '1', null, '0'];
        yield 'exp de 0' => [Operation::Exp, '0', null, '1'];
        yield 'fatorial de 5' => [Operation::Factorial, '5', null, '120'];
        yield 'fatorial de 0' => [Operation::Factorial, '0', null, '1'];
        yield 'valor absoluto' => [Operation::Abs, '-42.5', null, '42.5'];
    }

    #[DataProvider('validCases')]
    public function testCalculatesValidOperations(Operation $op, string $a, ?string $b, string $expected): void
    {
        $this->assertSame($expected, $this->calculator->calculate($op, $a, $b));
    }

    public function testTrigonometryInRadians(): void
    {
        $this->assertSame('1', $this->calculator->calculate(Operation::Sin, (string) (M_PI / 2), null, 'rad'));
        $this->assertSame('-1', $this->calculator->calculate(Operation::Cos, (string) M_PI, null, 'rad'));
    }

    public function testDivisionByZeroThrows(): void
    {
        $this->expectException(CalculationException::class);
        $this->calculator->calculate(Operation::Divide, '5', '0');
    }

    public function testSqrtOfNegativeThrows(): void
    {
        $this->expectException(CalculationException::class);
        $this->calculator->calculate(Operation::Sqrt, '-9');
    }

    public function testLogOfZeroThrows(): void
    {
        $this->expectException(CalculationException::class);
        $this->calculator->calculate(Operation::Ln, '0');
    }

    public function testFactorialOfDecimalThrows(): void
    {
        $this->expectException(CalculationException::class);
        $this->calculator->calculate(Operation::Factorial, '2.5');
    }

    public function testTangentOf90DegreesThrows(): void
    {
        $this->expectException(CalculationException::class);
        $this->calculator->calculate(Operation::Tan, '90', null, 'deg');
    }

    public function testInvalidAngleModeThrows(): void
    {
        $this->expectException(CalculationException::class);
        $this->calculator->calculate(Operation::Sin, '30', null, 'grad');
    }

    public function testInvalidNumberThrows(): void
    {
        $this->expectException(CalculationException::class);
        $this->calculator->calculate(Operation::Add, 'abc', '1');
    }

    public function testMissingSecondOperandThrows(): void
    {
        $this->expectException(CalculationException::class);
        $this->calculator->calculate(Operation::Add, '1');
    }
}
