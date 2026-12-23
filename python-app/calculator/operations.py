
import math
from typing import Callable, Union


Number = Union[int, float]


class CalculatorError(Exception):
    """Base exception for calculator errors."""


class DivisionByZeroError(CalculatorError):
    """Raised when attempting division or modulo by zero."""


class InvalidInputError(CalculatorError):
    """Raised when invalid input or operation is provided."""


def _validate_number(value: Number, name: str) -> float:
    """Validate and convert input to a finite number."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise InvalidInputError(f"{name} must be a number.")

    result = float(value)

    if not math.isfinite(result):
        raise InvalidInputError(f"{name} must be a finite number.")

    return result


def add(a: Number, b: Number) -> float:
    """Return the sum of two numbers."""
    return _validate_number(a, "a") + _validate_number(b, "b")


def subtract(a: Number, b: Number) -> float:
    """Return the difference between two numbers."""
    return _validate_number(a, "a") - _validate_number(b, "b")


def multiply(a: Number, b: Number) -> float:
    """Return the product of two numbers."""
    return _validate_number(a, "a") * _validate_number(b, "b")


def divide(a: Number, b: Number) -> float:
    """Return the division of two numbers."""
    left = _validate_number(a, "a")
    right = _validate_number(b, "b")

    if right == 0.0:
        raise DivisionByZeroError("Cannot divide by zero.")

    return left / right


def modulo(a: Number, b: Number) -> float:
    """Return the remainder of a divided by b."""
    left = _validate_number(a, "a")
    right = _validate_number(b, "b")

    if right == 0.0:
        raise DivisionByZeroError("Cannot calculate modulo by zero.")

    return left % right


_OPERATIONS: dict[str, Callable[[Number, Number], float]] = {
    "add": add,
    "subtract": subtract,
    "multiply": multiply,
    "divide": divide,
    "modulo": modulo,
}


def calculate(operation: str, a: Number, b: Number) -> float:
    """Execute a calculator operation after normalizing its name."""
    if not isinstance(operation, str):
        raise InvalidInputError("Operation must be a string.")

    operation = operation.lower().strip()

    if operation not in _OPERATIONS:
        supported = ", ".join(sorted(_OPERATIONS.keys()))
        raise InvalidInputError(
            f"Unsupported operation '{operation}'. Supported: {supported}."
        )

    return _OPERATIONS[operation](a, b)