"""Command-line interface for the calculator application."""

from __future__ import annotations

import argparse
import sys
from typing import Sequence

from .operations import CalculatorError, calculate


def _parse_float(raw: str) -> float:
    """Parse a numeric CLI argument into a finite float."""
    try:
        return float(raw)
    except ValueError as exc:
        raise argparse.ArgumentTypeError(f"Invalid numeric value: '{raw}'") from exc


def build_parser() -> argparse.ArgumentParser:
    """Construct the CLI argument parser."""
    parser = argparse.ArgumentParser(
        prog="calculator",
        description="Perform validated arithmetic operations.",
    )
    parser.add_argument(
        "operation",
        choices=["add", "subtract", "multiply", "divide"],
        help="Arithmetic operation to execute.",
    )
    parser.add_argument("a", type=_parse_float, help="First operand.")
    parser.add_argument("b", type=_parse_float, help="Second operand.")
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """CLI entrypoint returning exit code 0 on success and 1 on error."""
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        result = calculate(args.operation, args.a, args.b)
    except CalculatorError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    if result.is_integer():
        print(int(result))
    else:
        print(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
