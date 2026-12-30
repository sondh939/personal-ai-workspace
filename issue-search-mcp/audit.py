import json
import sys
from datetime import datetime, timezone
from uuid import uuid4


def record(layer, actor, operation, allowed, reason, request_id=None):
    # Only numeric protocol IDs are safe to echo. String IDs can carry secrets.
    event = dict(time=datetime.now(timezone.utc).isoformat(), layer=layer, actor=actor,
                 request_id=request_id if type(request_id) is int else uuid4().hex,
                 operation=operation, decision="allow" if allowed else "deny", reason=reason)
    print(json.dumps(event), file=sys.stderr, flush=True)
