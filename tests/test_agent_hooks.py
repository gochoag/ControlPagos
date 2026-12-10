import json
import os
import subprocess
import sys
import time
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent
AGENTS_DIR = REPO_ROOT / ".agents"


def run_hook(script_name, payload):
    proc = subprocess.run(
        [sys.executable, str(AGENTS_DIR / "hooks" / script_name)],
        cwd=str(AGENTS_DIR),
        input=json.dumps(payload).encode("utf-8"),
        capture_output=True,
        check=True,
    )
    assert proc.stderr == b""
    return json.loads(proc.stdout.decode("utf-8"))


def test_hooks_json_only_registers_session_start_and_stop():
    config = json.loads((AGENTS_DIR / "hooks.json").read_text(encoding="utf-8"))
    rule_hook = config["controlpagos-rules-check"]
    assert "SessionStart" in rule_hook
    assert "Stop" in rule_hook
    for entry in config.values():
        assert "PreToolUse" not in entry


def test_session_start_injects_rules_reminder():
    res = run_hook("session_start.py", {"conversationId": "test", "cwd": str(REPO_ROOT)})
    steps = res.get("injectSteps") or []
    assert len(steps) == 1
    msg = steps[0]["systemMessage"]["systemMessage"]
    assert "AGENTS.md" in msg
    assert "design/" in msg


def test_stop_hook_passes_on_clean_repo():
    res = run_hook(
        "verify_stop.py",
        {"cwd": str(REPO_ROOT), "terminationReason": "NO_TOOL_CALL", "continuationActive": False},
    )
    assert res == {"decision": "allow"}


def test_stop_hook_detects_prototype_leftover_and_avoids_loops(tmp_path):
    (tmp_path / "AGENTS.md").write_text((REPO_ROOT / "AGENTS.md").read_text(encoding="utf-8"), encoding="utf-8")
    (tmp_path / "CLAUDE.md").write_text((REPO_ROOT / "CLAUDE.md").read_text(encoding="utf-8"), encoding="utf-8")
    app_js = tmp_path / "controlpagos" / "static" / "js" / "core" / "app.js"
    app_js.parent.mkdir(parents=True)
    app_js.write_text('<button>Probar aviso</button>', encoding="utf-8")

    res = run_hook(
        "verify_stop.py",
        {"cwd": str(tmp_path), "terminationReason": "NO_TOOL_CALL", "continuationActive": False},
    )
    assert res["decision"] == "continue"
    assert "probar aviso" in res["reason"].lower()

    # Con continuationActive=True nunca entra en bucle infinito.
    res_retry = run_hook(
        "verify_stop.py",
        {"cwd": str(tmp_path), "terminationReason": "NO_TOOL_CALL", "continuationActive": True},
    )
    assert res_retry == {"decision": "allow"}


def test_stop_hook_flags_uncompiled_css(tmp_path):
    (tmp_path / "AGENTS.md").write_text((REPO_ROOT / "AGENTS.md").read_text(encoding="utf-8"), encoding="utf-8")
    (tmp_path / "CLAUDE.md").write_text((REPO_ROOT / "CLAUDE.md").read_text(encoding="utf-8"), encoding="utf-8")
    css_dir = tmp_path / "controlpagos" / "static" / "css"
    css_dir.mkdir(parents=True)
    style_css = css_dir / "style.css"
    source_css = css_dir / "source.css"
    style_css.write_text("/* old */", encoding="utf-8")
    source_css.write_text("/* new */", encoding="utf-8")
    now = time.time()
    os.utime(style_css, (now - 10, now - 10))
    os.utime(source_css, (now, now))

    res = run_hook(
        "verify_stop.py",
        {"cwd": str(tmp_path), "terminationReason": "NO_TOOL_CALL", "continuationActive": False},
    )
    assert res["decision"] == "continue"
    assert "npm run build:css" in res["reason"]
