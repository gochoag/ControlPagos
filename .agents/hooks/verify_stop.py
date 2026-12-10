import json
import os
import sys
from pathlib import Path


BANNED_PROTOTYPE_MARKERS = [
    "probar aviso",
    "probar toast",
    "probar push",
    "vista previa texto",
    "vista previa de texto",
    "ver muestra",
    "whatsapp-lab",
    "btn-demo-",
    "demo-login",
    "orden cronológico · textos largos sin distorsión",
    "orden cronologico · textos largos sin distorsion",
    "fondo blanco de alto contraste",
    "aviso toast",
    "· 09:00",
    "wa-tabs",
]

SCAN_EXTENSIONS = {".html", ".js", ".css"}
REQUIRED_RULE_HEADINGS = (
    "## Git: solo lectura",
    "## Propuestas de diseño",
    "## Cero restos de prototipo en producción",
)


def emit(payload):
    sys.stdout.write(json.dumps(payload, ensure_ascii=True))


def find_repo_root(payload):
    candidates = []
    if payload.get("cwd"):
        candidates.append(Path(payload["cwd"]))
    for wp in payload.get("workspacePaths") or []:
        if wp:
            candidates.append(Path(wp))
    candidates.append(Path(__file__).resolve().parent.parent.parent)
    for root in candidates:
        if (root / "controlpagos").is_dir():
            return root
    return candidates[0]


def scan_prototype_leftovers(repo_root):
    issues = []
    app_dir = repo_root / "controlpagos"
    if not app_dir.is_dir():
        return issues
    for path in app_dir.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in SCAN_EXTENSIONS:
            continue
        rel = path.relative_to(repo_root).as_posix()
        if "/vendor/" in f"/{rel}/" or rel.endswith("/style.css"):
            continue
        try:
            text = path.read_text(encoding="utf-8", errors="replace").lower()
        except OSError:
            continue
        for marker in BANNED_PROTOTYPE_MARKERS:
            if marker in text:
                issues.append(f"Resto de prototipo '{marker}' encontrado en {rel}")
    return issues


def check_rules_files(repo_root):
    issues = []
    for filename in ("AGENTS.md", "CLAUDE.md"):
        fpath = repo_root / filename
        if not fpath.is_file():
            issues.append(f"Falta el archivo de reglas {filename}")
            continue
        content = fpath.read_text(encoding="utf-8", errors="replace")
        for heading in REQUIRED_RULE_HEADINGS:
            if heading not in content:
                issues.append(f"{filename} no contiene la seccion '{heading}'")
    return issues


def check_compiled_css(repo_root):
    source_css = repo_root / "controlpagos" / "static" / "css" / "source.css"
    style_css = repo_root / "controlpagos" / "static" / "css" / "style.css"
    if source_css.is_file() and style_css.is_file():
        if source_css.stat().st_mtime > style_css.stat().st_mtime + 2:
            return ["controlpagos/static/css/source.css es mas reciente que style.css: ejecuta 'npm run build:css'."]
    return []


def main():
    raw = sys.stdin.buffer.read().decode("utf-8", errors="replace").strip()
    try:
        payload = json.loads(raw) if raw else {}
    except json.JSONDecodeError:
        payload = {}

    # Solo valida al terminar normalmente un turno y nunca re-entra en bucle.
    if payload.get("continuationActive") or payload.get("terminationReason", "NO_TOOL_CALL") != "NO_TOOL_CALL":
        emit({"decision": "allow"})
        return

    repo_root = find_repo_root(payload)
    issues = []
    issues.extend(check_rules_files(repo_root))
    issues.extend(scan_prototype_leftovers(repo_root))
    issues.extend(check_compiled_css(repo_root))

    if issues:
        reason = "Validacion previa a entregar (AGENTS.md): corrige esto antes de responder al usuario: " + "; ".join(issues)
        emit({"decision": "continue", "reason": reason})
        return

    emit({"decision": "allow"})


if __name__ == "__main__":
    main()
