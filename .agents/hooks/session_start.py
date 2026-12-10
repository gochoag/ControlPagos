import json
import sys


def main():
    # Consume stdin per hook contract.
    sys.stdin.buffer.read()
    output = {
        "injectSteps": [
            {
                "systemMessage": {
                    "systemMessage": (
                        "Reglas activas de ControlPagos (AGENTS.md / CLAUDE.md): "
                        "1) Lee PROJECT_MEMORY.md y actualizalo al terminar cambios relevantes. "
                        "2) Git es solo lectura (el usuario usa GitHub Desktop). "
                        "3) Nunca modifiques la UI real (controlpagos/templates, static/css, static/js, tailwind.config.cjs) "
                        "sin propuesta interactiva en design/ servida en vivo y aprobacion explicita. "
                        "4) Cero restos de prototipo en produccion (sin botones de prueba, vistas previas demo ni textos de pitch)."
                    )
                }
            }
        ]
    }
    sys.stdout.write(json.dumps(output, ensure_ascii=True))


if __name__ == "__main__":
    main()
