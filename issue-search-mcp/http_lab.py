"""Loopback-only OAuth test harness. The test supplies user consent out of band."""
import base64
import hashlib
import json
import re
import secrets
import time
from urllib.parse import urlencode

import jwt
from mcp.server.streamable_http_manager import StreamableHTTPSessionManager
from starlette.requests import Request
from starlette.responses import JSONResponse, RedirectResponse

from audit import record
from policy import Principal, REQUIRED
from server import build_server

METADATA = "/.well-known/oauth-protected-resource/mcp"
CALLBACK = "http://127.0.0.1:8765/callback"


def challenge(verifier):
    hashed = hashlib.sha256(verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(hashed).rstrip(b"=").decode()


class Lab:
    def __init__(self, port):
        self.host = f"127.0.0.1:{port}"
        self.issuer = f"http://{self.host}"
        self.resource = self.issuer + "/mcp"
        self.key = secrets.token_bytes(32)
        self.codes = {}
        self.grants = set()
        self.downstream_key = secrets.token_urlsafe(32)
        self.downstream_calls = []

    def authorize(self, p):
        client = p.get("client_id")
        scopes = frozenset(p.get("scope", "").split())
        if (client not in ("a", "b") or p.get("redirect_uri") != CALLBACK
                or p.get("response_type") != "code" or not p.get("state")
                or p.get("resource") != self.resource or p.get("code_challenge_method") != "S256"
                or not re.fullmatch(r"[A-Za-z0-9_-]{43}", p.get("code_challenge", ""))
                or not scopes or not scopes <= set(REQUIRED.values())):
            return JSONResponse({"error": "invalid_request"}, 400)
        if ("demo", client, scopes) not in self.grants:
            return JSONResponse({"error": "access_denied"}, 403)
        code = secrets.token_urlsafe(32)
        self.codes[code] = (dict(p), time.monotonic() + 60)
        return RedirectResponse(CALLBACK + "?" + urlencode({"code": code, "state": p["state"]}), 302)

    def mint(self, client, scope, **changes):
        claims = dict(iss=self.issuer, aud=self.resource, sub="demo", client_id=client,
                      exp=int(time.time()) + 120, scope=scope)
        return jwt.encode({**claims, **changes}, self.key, algorithm="HS256")

    def exchange(self, form):
        original, expires = self.codes.pop(form.get("code"), ({}, 0))
        verifier = form.get("code_verifier", "")
        if (expires <= time.monotonic() or form.get("grant_type") != "authorization_code"
                or any(form.get(k) != original[k] for k in ("client_id", "resource", "redirect_uri"))
                or not re.fullmatch(r"[A-Za-z0-9._~-]{43,128}", verifier)
                or not secrets.compare_digest(challenge(verifier), original["code_challenge"])):
            return JSONResponse({"error": "invalid_grant"}, 400)
        token = self.mint(original["client_id"], original["scope"])
        return JSONResponse(dict(access_token=token, token_type="Bearer", expires_in=120),
                            headers={"Cache-Control": "no-store"})

    def authenticate(self, request):
        scheme, _, token = request.headers.get("authorization", "").partition(" ")
        if scheme.lower() != "bearer":
            return None
        try:
            return jwt.decode(token, self.key, algorithms=["HS256"], audience=self.resource,
                              issuer=self.issuer, options={"require": ["exp", "sub", "client_id", "scope"]})
        except jwt.InvalidTokenError:
            return None

    def mock_downstream(self, credential):
        self.downstream_calls.append(credential)
        return secrets.compare_digest(credential, self.downstream_key)

    async def __call__(self, scope, receive, send):
        request = Request(scope, receive)
        path = scope["path"]
        if (request.headers.get("host") != self.host
                or request.headers.get("origin", self.issuer) != self.issuer):
            response = JSONResponse({"error": "invalid_origin"}, 403)
        elif path == METADATA:
            response = JSONResponse(dict(resource=self.resource, authorization_servers=[self.issuer],
                                         scopes_supported=sorted(set(REQUIRED.values()))))
        elif path == "/.well-known/oauth-authorization-server":
            response = JSONResponse(dict(issuer=self.issuer, authorization_endpoint=self.issuer+"/authorize",
                                         token_endpoint=self.issuer+"/token", response_types_supported=["code"],
                                         code_challenge_methods_supported=["S256"]))
        elif path == "/authorize" and request.method == "GET":
            response = self.authorize(request.query_params)
        elif path == "/token" and request.method == "POST":
            response = self.exchange(await request.form())
        elif path == "/mcp" and request.method == "POST":
            return await self.mcp(request, send)
        else:
            response = JSONResponse({}, 405)
        await response(scope, receive, send)

    async def mcp(self, request, send):
        async def reject(status, reason):
            record("http", "anonymous", "mcp", False, reason)
            headers = {"WWW-Authenticate": f'Bearer resource_metadata="{self.issuer}{METADATA}"'}
            await JSONResponse({"error": reason}, status, headers)(request.scope, request.receive, send)

        claims = self.authenticate(request)
        if not claims:
            return await reject(401, "invalid_token")
        scopes = frozenset(claims["scope"].split())
        if (claims["sub"], claims["client_id"], scopes) not in self.grants:
            return await reject(403, "missing_consent")
        identity = Principal("demo", scopes)
        body = await request.body()
        try:
            message = json.loads(body)
        except ValueError:
            return await reject(400, "invalid_request")
        if not isinstance(message, dict) or not isinstance(message.get("params", {}), dict):
            return await reject(400, "invalid_request")
        method = message.get("method")
        name = message.get("params", {}).get("name")
        if method == "tools/call":
            if name != "search_issues" or not identity.permits("search_issues"):
                return await reject(403, "insufficient_scope")
        if ((method == "resources/read" and not identity.permits("read_issue"))
                or (method == "prompts/get" and not identity.permits("triage_issue"))):
            return await reject(403, "insufficient_scope")

        async def replay():
            nonlocal body
            if body is not None:
                data, body = body, None
                return {"type": "http.request", "body": data, "more_body": False}
            return await request.receive()

        def downstream():
            return self.mock_downstream(self.downstream_key)

        manager = StreamableHTTPSessionManager(build_server(identity, downstream),
                                              stateless=True, json_response=True)
        async with manager.run():
            await manager.handle_request(request.scope, replay, send)
