"""Comprehensive Pytest suite for calculator mathematical operations."""

from __future__ import annotations

import math
import pytest

from calculator import (
    DivisionByZeroError,
    InvalidInputError,
    add,
    calculate,
    divide,
    multiply,
    subtract,
)


def test_normal_addition() -> None:
    """Verify normal positive integer addition."""
    assert add(2, 3) == 5.0
    assert add(100, 250) == 350.0


def test_normal_subtraction() -> None:
    """Verify normal positive integer subtraction."""
    assert subtract(10, 4) == 6.0
    assert subtract(3, 9) == -6.0


def test_normal_multiplication() -> None:
    """Verify normal positive integer multiplication."""
    assert multiply(6, 7) == 42.0
    assert multiply(0, 15) == 0.0


def test_normal_division() -> None:
    """Verify normal division with exact and fractional results."""
    assert divide(20, 4) == 5.0
    assert divide(7, 2) == 3.5


def test_division_by_zero() -> None:
    """Verify dividing by zero raises DivisionByZeroError."""
    with pytest.raises(DivisionByZeroError, match="Cannot divide by zero"):
        divide(10, 0)
    with pytest.raises(DivisionByZeroError):
        divide(10, 0.0)


def test_negative_numbers() -> None:
    """Verify all operations handle negative operands accurately."""
    assert add(-5, -3) == -8.0
    assert add(-10, 4) == -6.0
    assert subtract(-5, -8) == 3.0
    assert multiply(-4, 3) == -12.0
    assert multiply(-4, -3) == 12.0
    assert divide(-15, 3) == -5.0
    assert divide(-15, -3) == 5.0


def test_decimal_numbers() -> None:
    """Verify floating-point decimal arithmetic precision."""
    assert add(1.25, 2.5) == pytest.approx(3.75)
    assert subtract(5.5, 2.2) == pytest.approx(3.3)
    assert multiply(2.5, 0.4) == pytest.approx(1.0)
    assert divide(7.5, 2.5) == pytest.approx(3.0)


@pytest.mark.parametrize(
    ("op", "a", "b"),
    [
        (add, "10", 5),
        (subtract, 10, None),
        (multiply, True, 3),
        (divide, 8, False),
        (add, [1, 2], 3),
        (multiply, float("nan"), 2),
        (divide, 10, float("inf")),
    ],
)
def test_invalid_input(op, a, b) -> None:
    """Verify invalid operand types, booleans, and non-finite floats raise InvalidInputError."""
    with pytest.raises(InvalidInputError):
        op(a, b)


def test_calculate_dispatch_and_invalid_operation() -> None:
    """Verify calculate dispatcher handles valid and invalid operation names."""
    assert calculate("add", 4, 5) == 9.0
    assert calculate("DIVIDE", 9, 3) == 3.0
    with pytest.raises(InvalidInputError, match="Unsupported operation"):
        calculate("modulo", 5, 2)
    with pytest.raises(InvalidInputError):
        calculate(123, 5, 2)  # type: ignore[arg-type]
