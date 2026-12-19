"""Tiny structured JSON logger so CloudWatch Logs Insights can query fields."""

import json
import logging
import sys

_LOGGER = logging.getLogger("kuhasa")
if not _LOGGER.handlers:
    _handler = logging.StreamHandler(sys.stdout)
    _handler.setFormatter(logging.Formatter("%(message)s"))
    _LOGGER.addHandler(_handler)
    _LOGGER.setLevel(logging.INFO)
    _LOGGER.propagate = False


def log_event(event, level="info", **fields):
    """Emit one JSON line: {"event": ..., ...fields}."""
    payload = {"event": event, **fields}
    line = json.dumps(payload, default=str, sort_keys=True)
    getattr(_LOGGER, level, _LOGGER.info)(line)
