"""Tests for the calculator CLI entrypoint."""

from __future__ import annotations

from calculator.cli import main


def test_cli_valid_operations(capsys) -> None:
    """Verify CLI prints expected results and returns exit code 0."""
    assert main(["add", "12", "8"]) == 0
    assert capsys.readouterr().out.strip() == "20"

    assert main(["divide", "7", "2"]) == 0
    assert capsys.readouterr().out.strip() == "3.5"


def test_cli_division_by_zero(capsys) -> None:
    """Verify CLI prints error to stderr and returns exit code 1 on division by zero."""
    assert main(["divide", "10", "0"]) == 1
    assert "Cannot divide by zero" in capsys.readouterr().err
