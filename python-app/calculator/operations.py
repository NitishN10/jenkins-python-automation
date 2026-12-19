"""Core mathematical operations with strict input validation and error handling."""

from __future__ import annotations

import math
from typing import Callable, Union

Number = Union[int, float]


class CalculatorError(Exception):
    """Base exception for all calculator errors."""


class InvalidInputError(CalculatorError, ValueError):
    """Raised when an input operand or operation name is invalid."""


class DivisionByZeroError(CalculatorError, ZeroDivisionError):
    """Raised when attempting to divide by zero."""


def _validate_number(value: object, name: str) -> float:
    """Validate that an operand is a finite real number (excluding booleans)."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise InvalidInputError(
            f"Operand '{name}' must be an int or float, got {type(value).__name__}."
        )
    numeric = float(value)
    if math.isnan(numeric) or math.isinf(numeric):
        raise InvalidInputError(f"Operand '{name}' must be a finite number.")
    return numeric


def add(a: Number, b: Number) -> float:
    """Return the sum of a and b."""
    left = _validate_number(a, "a")
    right = _validate_number(b, "b")
    return left + right


def subtract(a: Number, b: Number) -> float:
    """Return the difference a - b."""
    left = _validate_number(a, "a")
    right = _validate_number(b, "b")
    return left - right


def multiply(a: Number, b: Number) -> float:
    """Return the product of a and b."""
    left = _validate_number(a, "a")
    right = _validate_number(b, "b")
    return left * right


def divide(a: Number, b: Number) -> float:
    """Return the quotient a / b, raising DivisionByZeroError if b is zero."""
    left = _validate_number(a, "a")
    right = _validate_number(b, "b")
    if right == 0.0:
        raise DivisionByZeroError("Cannot divide by zero.")
    return left / right


_OPERATIONS: dict[str, Callable[[Number, Number], float]] = {
    "add": add,
    "subtract": subtract,
    "multiply": multiply,
    "divide": divide,
}


def calculate(operation: str, a: Number, b: Number) -> float:
    """Execute a named arithmetic operation on two validated operands."""
    if not isinstance(operation, str):
        raise InvalidInputError("Operation name must be a string.")
    key = operation.strip().lower()
    handler = _OPERATIONS.get(key)
    if handler is None:
        supported = ", ".join(sorted(_OPERATIONS))
        raise InvalidInputError(
            f"Unsupported operation '{operation}'. Supported: {supported}."
        )
    return handler(a, b)
