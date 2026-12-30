import hashlib
import json
import os
import secrets
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory

SCOPES = {"reader": frozenset({"issues:read", "prompts:read"}),
          "prompt": frozenset({"prompts:read"})}
REQUIRED = {"search_issues": "issues:read", "read_issue": "issues:read",
            "triage_issue": "prompts:read"}


@dataclass(frozen=True)
class Principal:
    actor: str
    scopes: frozenset[str]

    def permits(self, operation):
        return operation in REQUIRED and REQUIRED[operation] in self.scopes


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


@contextmanager
def credentials(role):
    with TemporaryDirectory() as directory:
        store = Path(directory) / "identities.json"
        token = secrets.token_urlsafe(32)
        store.write_text(json.dumps({digest(token): role}))
        yield {"ISSUE_STORE": str(store), "ISSUE_TOKEN": token}


def local_identity():
    token = os.environ.pop("ISSUE_TOKEN", "")
    try:
        if token:
            store = json.loads(Path(os.environ["ISSUE_STORE"]).read_text())
            role = store[digest(token)]
            return Principal(role, SCOPES[role])
    except (OSError, KeyError, ValueError, TypeError):
        pass
    return Principal("anonymous", frozenset())
