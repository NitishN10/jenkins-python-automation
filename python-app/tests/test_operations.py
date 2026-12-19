
import pytest

from calculator.operations import (
    add,
    subtract,
    multiply,
    divide,
    modulo,
    calculate,
    DivisionByZeroError,
    InvalidInputError,
)


def test_normal_addition() -> None:
    assert add(10, 5) == 15.0


def test_normal_subtraction() -> None:
    assert subtract(10, 5) == 5.0


def test_normal_multiplication() -> None:
    assert multiply(10, 5) == 50.0


def test_normal_division() -> None:
    assert divide(10, 5) == 2.0


def test_division_by_zero() -> None:
    with pytest.raises(DivisionByZeroError):
        divide(10, 0)


def test_negative_numbers() -> None:
    assert add(-10, 5) == -5.0


def test_decimal_numbers() -> None:
    assert add(2.5, 3.5) == 6.0


def test_modulo_operation() -> None:
    assert modulo(10, 3) == 1.0


def test_modulo_by_zero() -> None:
    with pytest.raises(DivisionByZeroError):
        modulo(10, 0)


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
    """Verify invalid operands raise InvalidInputError."""
    with pytest.raises(InvalidInputError):
        op(a, b)


def test_calculate_dispatch_and_invalid_operation() -> None:
    """Verify calculate dispatcher handles valid and invalid operation names."""
    assert calculate("add", 4, 5) == 9.0
    assert calculate("DIVIDE", 9, 3) == 3.0

    # Verify modulo operation
    assert calculate("modulo", 5, 2) == 1.0

    # Verify unsupported operation
    with pytest.raises(InvalidInputError, match="Unsupported operation"):
        calculate("power", 5, 2)

    with pytest.raises(InvalidInputError):
        calculate(123, 5, 2)  # type: ignore[arg-type]
