import json
import os
import threading
from decimal import Decimal
from pathlib import Path

from botocore.config import Config


def dec(obj):
    """Recursively convert floats to Decimal for DynamoDB."""
    if isinstance(obj, float):
        return Decimal(str(obj))
    if isinstance(obj, dict):
        return {k: dec(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [dec(v) for v in obj]
    return obj


def plain(obj):
    """Recursively convert Decimal back to int/float."""
    if isinstance(obj, Decimal):
        return int(obj) if obj % 1 == 0 else float(obj)
    if isinstance(obj, dict):
        return {k: plain(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [plain(v) for v in obj]
    return obj


class LocalTable:
    """In-memory + JSON-backed DynamoDB-compatible single-table store for local dev.

    Uses a process lock and atomic rename so concurrent local requests cannot corrupt
    or partially overwrite local_state.json.
    """

    def __init__(self, path=None):
        default_path = os.environ.get("LOCAL_STATE_PATH")
        self.path = Path(path) if path else Path(default_path) if default_path else Path(__file__).parent / "local_state.json"
        self.items = {}
        self._lock = threading.RLock()
        self._load()

    def _load(self):
        if self.path.exists():
            try:
                data = json.loads(self.path.read_text())
                self.items = data.get("items", {})
            except Exception:
                self.items = {}

    def _save(self):
        tmp = self.path.with_suffix(self.path.suffix + ".tmp")
        tmp.write_text(json.dumps({"items": self.items}, default=float, indent=2))
        os.replace(tmp, self.path)

    @staticmethod
    def _key(pk, sk):
        return f"{pk}||{sk}"

    def get_item(self, Key):
        with self._lock:
            k = self._key(Key["PK"], Key["SK"])
            item = self.items.get(k)
            return {"Item": plain(item)} if item is not None else {}

    def put_item(self, Item):
        with self._lock:
            p = plain(Item)
            k = self._key(p["PK"], p["SK"])
            self.items[k] = p
            self._save()

    def update_item(self, Key, UpdateExpression, ExpressionAttributeValues, ConditionExpression=None):
        with self._lock:
            k = self._key(Key["PK"], Key["SK"])
            item = dict(self.items.get(k, {"PK": Key["PK"], "SK": Key["SK"]}))

            if ConditionExpression:
                # Supported conditions used by KUHASA:
                #   attribute_not_exists(last_notified_status) OR last_notified_status <> :s
                #   last_notified_status <> :s
                target = plain(ExpressionAttributeValues[":s"]) if ":s" in ExpressionAttributeValues else None
                allows_missing = "attribute_not_exists" in ConditionExpression
                if target is not None:
                    current = item.get("last_notified_status")
                    if current is not None and current == target:
                        raise RuntimeError("ConditionalCheckFailedException: already notified")
                    if current is None and not allows_missing:
                        raise RuntimeError("ConditionalCheckFailedException: attribute missing")

            # Parse simple SET a = :x, b = :y expressions
            expr = UpdateExpression.replace("SET ", "").strip()
            for part in expr.split(","):
                field, placeholder = [p.strip() for p in part.split("=")]
                item[field] = plain(ExpressionAttributeValues[placeholder])

            self.items[k] = item
            self._save()

    def query_alerts(self, journey_id):
        with self._lock:
            prefix = f"ALERT#{journey_id}||"
            alerts = [plain(v) for k, v in self.items.items() if k.startswith(prefix)]
        alerts.sort(key=lambda x: x.get("SK", ""), reverse=True)
        return alerts

    def clear_alerts(self, journey_id):
        with self._lock:
            prefix = f"ALERT#{journey_id}||"
            self.items = {k: v for k, v in self.items.items() if not k.startswith(prefix)}
            self._save()


class LocalSns:
    """Records SNS notifications locally when TOPIC_ARN is not configured."""

    def __init__(self):
        self.messages = []

    def publish(self, TopicArn, Subject, Message):
        entry = {"topic": TopicArn, "subject": Subject, "message": Message}
        self.messages.insert(0, entry)
        self.messages = self.messages[:25]
        return {"MessageId": f"local-{len(self.messages)}"}


def _aws_config():
    return Config(
        connect_timeout=2,
        read_timeout=4,
        retries={"max_attempts": 2, "mode": "standard"},
    )


def get_storage():
    """Return DynamoDB table & SNS client if configured, else local adapters."""
    table_name = os.environ.get("TABLE_NAME")
    topic_arn = os.environ.get("TOPIC_ARN")
    if table_name and topic_arn:
        import boto3

        cfg = _aws_config()
        ddb = boto3.resource("dynamodb", config=cfg)
        sns = boto3.client("sns", config=cfg)
        return ddb.Table(table_name), sns, False
    return LocalTable(), LocalSns(), True
