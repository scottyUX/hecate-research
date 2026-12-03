"""E10 C1 on Nautilus: the student vLLM answers one Codex-style request with a tool call.

Codex talks to vLLM through the agent server's proxy with wire_api = "responses"
(advisor-models codex_session.py). This sends one Responses API request with a
shell function tool and checks that vLLM 0.20 accepts it and returns a parsed
function_call (Qwen3-Coder tool-call parser), not tool markup in the text.
Standard library only. Exit 0 = C1 passed.

Usage: python3 c1_vllm_check.py http://127.0.0.1:8110/v1 [model]
"""

import json
import sys
import urllib.request


def main() -> int:
    base = sys.argv[1].rstrip("/")
    model = sys.argv[2] if len(sys.argv) > 2 else "student"
    body = {
        "model": model,
        "instructions": "You are a coding agent. Use the shell tool to run commands.",
        "input": [{"role": "user", "content": "List the files in the current directory."}],
        "tools": [{
            "type": "function",
            "name": "shell",
            "description": "Run a shell command and return its output.",
            "parameters": {"type": "object",
                           "properties": {"command": {"type": "array", "items": {"type": "string"}}},
                           "required": ["command"]},
        }],
        "tool_choice": "auto",
        "max_output_tokens": 256,
    }
    req = urllib.request.Request(f"{base}/responses", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        res = json.load(r)
    calls = [o for o in res.get("output", []) if o.get("type") == "function_call"]
    if not calls:
        print(f"C1 FAILED: no function_call in output: {json.dumps(res.get('output'))[:2000]}", file=sys.stderr)
        return 1
    c = calls[0]
    try:
        args = json.loads(c.get("arguments") or "")
    except ValueError:
        print(f"C1 FAILED: arguments are not JSON: {c.get('arguments')!r}", file=sys.stderr)
        return 1
    if c.get("name") != "shell" or not isinstance(args.get("command"), list):
        print(f"C1 FAILED: unexpected call {c.get('name')!r} {args!r}", file=sys.stderr)
        return 1
    print(f"C1 OK: {c['name']}({json.dumps(args)})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
