# PROJECT_MEMORY — ControlPagos

Bitácora para ponerse al día rápido: qué se hizo y qué se decidió, por fecha (lo más reciente arriba). Breve: el detalle está en el código y en `git log`. Reglas de trabajo en [CLAUDE.md](CLAUDE.md).

## Estado actual

- **En producción:** `https://controlpagos.cfd` desplegado en el VPS (Cloudflare + DNSSEC + nginx + PostgreSQL compartido).
- **Datos y app:**
  - usuario `ochy` creado y `bd.json` cargado en producción;
  - APK `app-v3.0.0` (firmado y publicado por el CI) instalado en el teléfono del usuario;
  - keystore en `%USERPROFILE%\claves-controlpagos\`, con copia en el gestor de contraseñas.
- **Vigilancia:** monitor de Uptime Kuma (HTTP con palabra clave `ok` en `/health`, aviso por Telegram). HSTS activo en Cloudflare: 6 meses, con subdominios, sin preload.
- **Pendiente:**
  1. Apagar PythonAnywhere.
  2. Subir los cambios locales pendientes: `.gitignore` con `*.pem`/`*.key`/`*.crt`, cabeceras duplicadas eliminadas y esta bitácora.
  3. Comprobar la primera actualización real desde la app (3.0.0 → siguiente): permiso «instalar apps desconocidas» y aviso de Play Protect.

---

## 2026-12-25 — P005 Actualizar la app sin salir de ella (aprobado y aplicado)

- **Qué falló:** se desplegó `MIN_APP_BUILD = 3` sin subir a mano el tag `app-v3`. La app 2 quedó bloqueada y su botón descargaba otra vez la 2. El workflow no estaba roto: dependía de un paso manual.
- **CI:** `apk.yml` ya no se dispara con tags. `deploy.yml` lo llama en cada PR y en cada push a `main`, **antes** de desplegar. Si sube la versión, compila (y en `main` publica el release); si cambia la parte nativa sin subirla, falla.
- **Tags `app-vX.Y.Z`** (decisión del usuario): salen de `versionName` y los crea el CI. `versionCode` sigue siendo un entero porque lo exige Android.
- **Instalador nativo:** `AppUpdatePlugin.java` abre el instalador de Android con el APK descargado y rechaza los de otra app. La descarga usa `Filesystem.downloadFile`, ya instalado (obsoleto desde la 7.1; si desaparece, pasar a `@capacitor/file-transfer`). Entra en la versión 3.0.0, que nunca llegó a publicarse.
- **Pantalla (P005,** `design/2026-12-25-P005-actualizacion-app/`**):** `showUpdateRequired` en `native-bridge.js` y `.update-*` en `source.css`. Usa la placa del login; el botón se llena con el avance. Si se cancela en Android, «Instalar» no vuelve a descargar. Los APK sin `AppUpdate` conservan la descarga por navegador.
- Probado en MuMuPlayer con el código final: descarga real desde GitHub, rechazo de un APK ajeno, corte de red a medias, reintento, cancelar y reabrir sin descargar, y paso de la build 3 a la 4. **Sin probar:** el permiso «instalar apps desconocidas» (MuMu no lo pide) y una actualización entre dos releases reales. El workflow ya publicó `app-v3.0.0` antes de desplegar. MuMu trae WebView 110, sin `color-mix()`: allí toda la app se ve sin bordes.
- Plugins Impeccable y `frontend-design` activados en `.claude/settings.local.json`; se cargan al abrir una sesión nueva.
- **«Instalando…» sin fin en el teléfono (Infinix, Android 13):** no era el APK. Play Protect quería mostrar un aviso, Google Play cerraba su propia ventana (`PlayProtectDialogsActivity started without readable params; finishing`) y el instalador esperaba para siempre. Se arregló forzando la detención de Google Play Store, abriéndola de nuevo y cerrando la ventana colgada: si no se cierra, Android la vuelve a mostrar en vez de empezar otra instalación.
- El aviso real dice «Play Protect no vio una app de este desarrollador antes»; al aceptarlo, la 3.0.0 se instaló. Por ADB no aparece. Puede repetirse en próximas versiones.

---

## 2026-12-25 — P004 Estado de cuenta (aprobado y aplicado) y copiar/compartir en Android (corregido)

- **Copiar imagen (Android):** abría el menú de compartir porque el código lo hacía a propósito. Ahora copia de verdad con un plugin nativo propio (`ReceiptImagePlugin.java`). Si falla, avisa; nunca abre compartir.
- **Copiar texto (Android):** algunos WebView rechazan `navigator.clipboard` (`NotAllowedError`); `writeClipboardText` usa entonces `execCommand('copy')`.
- **Compartir:** el recibo ya no lleva el texto «Copia de seguridad de ControlPagos», sino persona y total como pie; cancelar el menú no muestra error. Las imágenes salen por `ReceiptImagePlugin` como `image/png`: el plugin Share envía varios archivos como `*/*`.
- **Botón Atrás:** hace lo mismo que Esc: cierra el diálogo o el menú abierto antes de cambiar de página.
- **Requiere APK nuevo:** `versionCode 3` y `MIN_APP_BUILD = 3`. El tag `app-v3` no se subió: ver la entrada siguiente (P005).
- Probado en MuMuPlayer (Android 15) con una app receptora propia: copiar y compartir, con una y dos imágenes. Sin probar: WhatsApp real. Atrás falló en una sesión y no se pudo repetir.
- **P004** (`design/2026-12-25-P004-estado-de-cuenta/`): el detalle anterior ocupaba demasiado en el chat. Ahora es una línea por movimiento, `dd/mm | monto | descripción`, y la imagen usa el mismo diseño (el usuario no quiere dos diseños: confunde a los clientes). Ambos salen de `buildStatement` en `reportFormatter.js`.
  - Los historiales largos se parten en imágenes de hasta 900 × 1350 px (15 movimientos = 1, 30 = 2, 60 = 4) y se copian una a una.
  - El año solo aparece si no es el actual; «SALDO A FAVOR» si pagó de más; «TOTAL AHORRADO» en ahorros.

---

## 2026-12-22 — P003 Registro rápido (aprobado y aplicado)

- La primera versión se rechazó: priorizaba PC y no se usó Impeccable. Reglas nuevas en `CLAUDE.md` / `AGENTS.md`: id y fecha por propuesta, dos servidores (PC y varias pantallas) que no se apagan hasta la aprobación, y PC y Android con el mismo peso.
- **Registro:** en PC se conserva la captura en línea. En móvil y tablet una sola hoja (`openCapture` en `app.js`) registra y edita: monto y descripción en la misma línea, personas recientes y saldo resultante (`describeResult`). El usuario rechazó un selector Deuda / Abono: el signo decide (`-40` = abono, `0` = nota). El campo de monto no lleva `inputmode`: algunos teclados de Android quitan la tecla `-`.
- **«+» del móvil:** abre la hoja en la sección actual; se eliminó el menú `#quick-add-menu`. «casa» y «Casa» se registran como la misma persona.
- **Resumen:** «Me deben» y «Debo» pasan a una sola lista, «Cuentas pendientes» (te debe / le debes / pagó de más), sin totales repetidos ni signo menos: el bloque anterior confundía al usuario.
- **Membresías:** tarjetas compactas ordenadas por fecha de pago y un interruptor para los avisos.
- **Tablet (768–1023 px):** barra lateral angosta fija. El viewport usa `interactive-widget=resizes-content` para que la hoja quede encima del teclado.
- No requiere APK nuevo. Pendiente de probar en un Android real: teclado y tecla `-`.

---

## 2026-12-08 — Reglas para Antigravity, hooks de cumplimiento y limpieza de restos de prototipo

- **Impeccable doctor:** [DESIGN.md](DESIGN.md) compactado a su mapa (`7.951` bytes; original respaldado en `.impeccable/design-full.md`) y `"buildPath": "code"` guardado en `.impeccable/config.json`.
- **Reglas unificadas:** creado [AGENTS.md](AGENTS.md) sincronizado con [CLAUDE.md](CLAUDE.md) (Antigravity carga `AGENTS.md`, no `CLAUDE.md`) y añadida la regla explícita de **cero restos de prototipo en producción**.
- **Hooks locales (`.agents/hooks.json`):** únicamente `SessionStart` (`session_start.py`, recuerda las reglas al iniciar sesión) y `Stop` (`verify_stop.py`, valida silenciosamente antes de entregar un resultado que no haya restos de prototipo en `controlpagos/`, que `AGENTS.md`/`CLAUDE.md` estén al día y que `style.css` esté recompilado; sin prompts `PreToolUse` por archivo). Cubiertos por `tests/test_agent_hooks.py`.
- **Limpieza de producción y ordenamiento (aprobado en `design/2026-12-08-limpieza-produccion/`):**
  - **Ordenamiento (`Mayor saldo`):** positivos de mayor a menor → negativos de mayor magnitud a menor (`-$180` antes que `-$60` y `-$40`) → `$0,00` siempre al fondo (A–Z).
  - **Recibo PNG en modal dedicado (`#receipt-modal`):** eliminados `"Vista previa texto"`, las pestañas comparativas `.wa-box`, los textos de pitch y `.drawer-foot` redundante.
  - **Membresías:** eliminados `"Probar aviso"`, el horario ficticio `· 09:00` y la jerga `"aviso toast"`; el aviso automático al abrir la app funciona en PC y móvil.
  - **Consistencia:** captura inline sin párrafo explicativo permanente en reposo; borrar deuda (`fa-fire`) en `Por Cobrar` ahora conserva las notas del cliente; `nextMem` en el Resumen ignora membresías sin fecha; badges del sidebar cuentan todos los grupos con saldo distinto de `$0,00`; tarjeta biométrica de `mobile-auth.js` alineada con `.cp-modal-panel`.
  - **Pruebas:** `bun test` (36/36) y `pytest` (37/37) en verde; `impeccable detect` con 0 hallazgos bloqueantes/warning.

---

## 2026-12-01 — Rediseño integral y unificación visual (Impeccable)

- **Regla de diseño en [CLAUDE.md](CLAUDE.md):** cualquier cambio visual futuro debe presentarse primero como prototipo interactivo en `design/` servido en vivo (sin apagar el servidor mientras se itera; solo se detiene tras aprobación explícita). `design/` y `.impeccable/` quedan en `.gitignore`.
- **Unificación visual completa** (aprobada en `design/2026-12-01-unificacion-app/propuesta-final/` y verificada con `impeccable-finish-reviewer`: `disposition: ship` y 0 hallazgos de `impeccable detect` en todas las rutas):
  - **Shell:** barra lateral plegable de `248px` con cabecera de `56px` alineada al píxel con el borde del `topbar`; en móvil, barra inferior de 5 botones (`Resumen · Cobrar · + · Pagar · Más`). Esqueleto inicial de líneas finas en lugar de spinner.
  - **Resumen:** balance neto protagonista, barra proporcional verde (`Me deben`) / rojo (`Debo`), listas con líneas finas (`Copiar` en un toque), columna derecha `Próximos pagos` clicable hacia Membresías y franja inferior unificada de 3 celdas (`Horas Clases · Ahorros · Membresías`).
  - **Listas de clientes (`Por Cobrar`, `Por Pagar`, `Horas Clases`, `Ahorros`):** diseño con líneas finas, iconos semánticos sin tachito (`fa-fire` para saldar deuda mientras hay saldo, `fa-user-xmark` solo cuando el saldo ya fue borrado), `<input type="number">` estricto (sin botón `±`), abonos `< 0` en rojo (`Abono`/`Retiro`), botón `Nota` + guardado automático como nota al ingresar `0` en `Por Cobrar` y `Ahorros`, y captura móvil en 2 filas con `Descripción` al 100 % de ancho.
  - **Formato numérico:** `.` para miles y `,` para decimales (`$1.250,50`, `-$140,00`, `5,5 h`).
  - **WhatsApp (texto + recibo PNG):** texto con `*Persona:*` y `*TOTAL PENDIENTE:*` arriba y una sola lista cronológica en 2 líneas por movimiento para evitar distorsión con descripciones largas; nuevo `controlpagos/static/js/domain/receiptImage.js` (Canvas 2x HD, fondo blanco `#FFFFFF` sin franjas decorativas) que copia PNG al portapapeles en PC y comparte vía `window.NativeApp.saveAndShareFile` en Android sin requerir nuevo APK.
  - **Membresías:** tarjetas en 2 columnas (inactivas con contraste WCAG AA completo), banner de recordatorios (`1 día antes`), aviso toast automático al entrar en PC y silencio por suscripción en `localStorage`. *(Notificaciones push nativas en segundo plano en Android quedan como mejora opcional para un release `app-v3` o cron Telegram en VPS.)*
  - **Estados y temas:** placas limpias `.auth-plate` en `login.html`, bloqueo y `offline.html`, todos leyendo `localStorage.themeIndex` antes de pintar para conservar los 4 temas oscuros (`Green Cascade`, `Musgo`, `Arena`, `Niebla`).
- **Documentación del sistema:** [DESIGN.md](DESIGN.md) y `.impeccable/design.json` generados a partir del código final.
- **Pruebas:** `bun test` (32/32) y `pytest` (31/31) en verde.

---

## 2026-11-15 — Plugin de diseño Impeccable

- Plugin `impeccable` instalado (scope usuario) con `claude plugin install impeccable@impeccable`: en la extensión de VS Code no existe `/plugin`.
- `/impeccable init` → [PRODUCT.md](PRODUCT.md): un solo usuario, uso igual en celular y PC, clases particulares cobradas por hora y reporte por WhatsApp como flujo central. Todavía no hay `DESIGN.md`.
- `/impeccable critique el resumen`: 19/40. Plan acordado: harden → layout → distill → quieter → colorize → adapt → harden modales → polish.
- **harden del Resumen (hecho):**
  - Contadores reales de personas con saldo, en lugar de "12 pendientes" / "3 deudas".
  - Si la primera carga falla, se muestra un panel de error con "Reintentar" en vez de `$0.00`; una recarga fallida conserva los últimos datos buenos.
  - Fallo de red con mensaje en español.
  - Aviso flotante con variante de error y `aria-live`; "Cargando tus datos…" al abrir.
  - Membresías: la insignia refleja `active`, "Cancelar" pasa a "Eliminar" y editar no reactiva.
- **layout del Resumen (hecho):**
  - Orden nuevo: primero el balance neto en grande; después los paneles "Me deben" y "Debo" (las 5 personas con más saldo, botón de copiar el reporte de WhatsApp, "Ver detalle" y "Agregar"); al final una franja de accesos a clases, ahorros y membresías con el próximo pago.
  - Se eliminaron `createSummaryCard`, "Acciones Rápidas" y el CSS `.dashboard-card`.
  - Nombres escapados con `escapeHtml`.
- **distill del Resumen (hecho):** el saldo de la barra lateral se oculta en el Resumen (el balance neto ya lo encabeza), sin frase explicativa bajo el balance, "Ver detalle" siempre, y se quitó la clase `.glass` sin uso.
- **quieter (hecho):**
  - Logo de la barra lateral sin texto degradado.
  - Tarjeta de saldo de la barra lateral plana: ya no morada, y su `h3` pasa a `p`.
  - Fondo principal sin degradado y menú activo sin sombra.
  - Totales de los paneles en semibold; el único ancla en negrita es el balance neto.
  - La animación de entrada solo al cambiar de sección: 6 px, 200 ms, ease-out-quart.
- **colorize (hecho):**
  - **Opacidad en los colores del tema:** `tailwind.config.cjs` mapea cada color del tema con `color-mix()`, así que ya se generan las clases como `bg-gray-800/50`. Antes Tailwind las omitía y en toda la app esas superficies se veían sin fondo y con bordes claros.
  - **Nuevo rol de acción:** `--theme-action` / `--theme-action-hover` (`brand-600` / `brand-700`), con texto blanco ≥ 4.5:1 en los tres temas; sustituye a `--theme-accent-hover`. El hover de los botones oscurece en vez de aclarar.
  - **Botones de peligro y éxito:** rose-600 → rose-700, emerald-700 → emerald-800.
  - Se quitaron los halos `shadow-*-500/20`.
  - **Bloqueo y login** con los colores del tema, en lugar de slate/teal fijos.
  - **Barra inferior y barra de desplazamiento** con variables del tema.
  - **`theme-color`:** sigue al tema (`applyTheme`); valor inicial `#071b25` también en el manifest y en `offline.html`.
  - **Pendiente:** el login no lee el tema guardado y siempre usa Green Cascade.
- **adapt del Resumen en el celular (hecho):**
  - Botón "+" en la barra inferior (entre Pagar y Clases). Abre un menú de registro rápido con "Me deben", "Debo" y "Clase", que se cierra con Esc, al tocar fuera o al navegar.
  - Etiquetas de la barra inferior a 12 px (antes 10.9 px).
  - Títulos del formulario: "Registrar lo que me deben" / "Registrar lo que debo", en vez de "Registrar Cobro (Deuda ajena)" / "Registrar Deuda (Propia)".
- **harden de los modales (hecho):**
  - **Doble toque:** un segundo toque en Eliminar borraba otro registro, y uno en Guardar duplicaba el registro. Ahora los dos botones se desactivan al primer toque (`openConfirmModal`, `closeModal`).
  - **Accesibilidad:** `role="dialog"` / `alertdialog` con `aria-modal` y títulos enlazados. Los títulos pasan de `h3` a `h2`, y la X tiene `aria-label="Cerrar"`.
  - **Teclado:** Esc cierra el diálogo de arriba, Tab queda dentro del diálogo y el foco vuelve al botón que lo abrió. Al abrir, el foco va al primer campo del formulario o a "Cancelar" en la confirmación.
  - Las tres confirmaciones de borrado pasan por `openConfirmModal`.
  - **Capas:** formulario `z-[70]`, confirmación `z-[80]` y aviso `z-[90]`. Antes la cabecera (`z-[60]`) quedaba encima del formulario.
- **polish del Resumen (hecho, 2026-11-16):** revisado con capturas a 390, 820, 1280 y 1440 px en estados con datos, vacío y error de carga; la consola sale limpia.
  - Totales de "Me deben" / "Debo" en $0.00 sin verde ni rojo, igual que el balance neto (con test).
  - "Agregar" y el botón de copiar alineados al borde derecho del panel (`-mr-3`); accesos inferiores con `px-5`, igual que los paneles.
  - Selección de texto con el color del tema (`::selection`).
- **Temas nuevos y barra inferior (2026-11-16):**
  - Se quitaron Deep Purple y Midnight Blue. Se agregaron 5 temas apagados a prueba: Pizarra, Musgo, Arena, Terracota y Niebla (el más claro). Son grises oscuros sin llegar a negro, con texto hueso y acentos poco saturados, y todos los pares miden ≥ 4.5:1. Green Cascade queda tal cual. El usuario eligió quedarse con **Musgo, Arena y Niebla**; Pizarra y Terracota se quitaron. Temas finales: Green Cascade, Musgo, Arena, Niebla.
  - Nuevos tokens: `--theme-strong` (lo que antes era `#fff`), `--theme-positive` y `--theme-negative`. En `tailwind.config.cjs`, `white`, `emerald-400` y `rose-400` pasan a esos tokens, así que los montos y los títulos siguen al tema.
  - Si el `themeIndex` guardado ya no existe, se vuelve a Green Cascade (con test).
  - El selector de temas se genera con un bucle Jinja; cada muestra lleva su `data-theme`.
  - **Rojos suavizados:** toda la familia `rose` sigue al tema. 300/400/500 usan `--theme-negative`, y 600/700 usan los nuevos `--theme-danger` / `--theme-danger-hover`: un rojo ladrillo apagado, con texto ≥ 5.4:1 en los 4 temas. También cambió Green Cascade (`#a23c4e` en lugar de `rose-600` carmín). El botón de eliminar del celular (`.group-delete`) ya no usa rgba fijos.
  - **Filas de registro en el celular:** borrar ya no va con `position: absolute` arriba a la derecha, separado del lápiz. Editar y borrar quedan juntos bajo el monto, redondos de 40 px; las notas usan lo mismo (`record-actions`). En las cabeceras de grupo, el nombre largo se recorta a una línea con "…" para no chocar con editar/copiar.
  - **Formulario rápido arriba:** "Agregar nuevo registro a X" pasa del final del grupo desplegado al principio, justo bajo la cabecera, en celular y PC. Antes, un cliente con muchos registros obligaba a bajar hasta el final para anotar algo (con test). Los registros siguen del más antiguo al más nuevo.
  - Barra inferior: Resumen · Cobrar · **+** · Pagar · Más. "Horas Clases" pasa al menú "Más", y "Más" se marca cuando estás en Clases, Ahorros o Membresías.

---

## 2026-11-14 — Paso de PythonAnywhere al VPS

**Avance (tarde)**
- **CI del PR #2:** se corrigió `pytest` → `python -m pytest`. Los tests generan su contraseña (era un falso positivo de GitGuardian por credenciales literales).
- **Cloudflare listo:**
  - nameservers `bruce`/`lana`;
  - un registro A `@` con proxy (la IP del VPS queda oculta) y sin `www`;
  - SSL Full (strict), Always HTTPS y TLS 1.2;
  - Origin Certificate de 15 años, guardado fuera del repo;
  - AOP **Global**;
  - Bot Fight Mode off y crawlers de IA y buscadores bloqueados.
  - Mientras el VPS no tenga sitio, `https://` da 525: es lo esperado.
- **DNSSEC:** DS `2371 13 2 A08A…A381` publicado en `.cfd`, coincide con la KSK de Cloudflare.
- Repo infra: PR #1 (plantillas) y PR #2 (`projects.yml`: `controlpagos`, 8111/8112, base `controlpagos`) mergeados.
- VPS:
  - `vps-new-project controlpagos` ejecutado;
  - la contraseña del rol se rotó con `ALTER ROLE` porque la URL original quedó expuesta en el chat;
  - `.env` escrito (`deploy:deploy 600`);
  - la clave `ci-controlpagos` está en `authorized_keys` de `deploy`.
- GitHub: los 7 secrets de despliegue están puestos (`gh` tiene activa la cuenta `exinoss`; para este repo usar `GH_TOKEN=$(gh auth token --user gochoag)`).
- **Primer despliegue OK** (workflow_dispatch). El primer push a `main` había fallado porque aún faltaban los secrets.
  - Funciona: `/health` 200, `/login` 200, `/api/data` 401 sin sesión, cookie `Secure; HttpOnly; SameSite=Lax`.
- **Datos en producción:** `createsuperuser` con `docker exec -it`. `bd.json` se subió por WinSCP a `/home/ochy/` (no a `/tmp`: es compartido), se cargó con `loaddata - < ~/bd.json` y luego se borró. El usuario se conecta con PuTTY/WinSCP (clave `.ppk`): el `ssh` de Git Bash no la usa.
- **APK:** la clave de firma se creó con el `keytool` de Android Studio (`jbr\bin`). Los 4 secrets `ANDROID_*` están puestos y el tag `app-v2` compiló bien en el CI. Hubo que desinstalar la app vieja, firmada con la clave de depuración.
- Se quitaron las cabeceras de seguridad de Flask: nginx (`vps-cabeceras.conf`) ya las pone y salían duplicadas (`X-Frame-Options` DENY y SAMEORIGIN a la vez).

**Decisiones**
- Despliegue en el VPS compartido "tecnomovil" (el usuario es su admin) siguiendo `infra-vps-tecnomovil`. Dominio `controlpagos.cfd` en la raíz. Puertos esperados: 8111/8112. Postgres compartido.
- `bd.json` es la fuente de verdad de los datos. La SQLite local (`instance/controlpagos.sqlite3`, 44 registros) eran pruebas y se descarta.
- PG local con Docker (`deploy/deploy-dev`, puerto 5433), no con el PG 17 nativo de Windows.
- APK distribuido por **GitHub Releases** (el repo es público). La app consulta `/api/app/version` y bloquea si `versionCode < MIN_APP_BUILD`.
- Hash de contraseñas: **Argon2id**, perfil RFC 9106 low-memory (t=3, 64 MiB, p=4).
  - Comparado con el scrypt de Werkzeug y con el perfil OWASP de 19 MiB, se mantiene este: la RAM se usa solo durante unos 65 ms por login.
  - Sin compatibilidad con scrypt: no había usuarios que migrar.
- CLI al estilo Django en `manage.py`. `loaddata` lee de stdin para cargar datos en el VPS con `docker exec -i` sin copiar archivos.
- Rate limit con Flask-Limiter en memoria (shortcut: el límite efectivo se multiplica por 4 con 2 workers × azul/verde; pasar a Redis si hay más usuarios).
- `infra-vps-tecnomovil` debe ser la única guía: se crearon `plantillas/` **agnósticas del lenguaje** con `<MARCADORES>` y tabla por lenguaje en guía 02 §2.4. ControlPagos es la primera adaptación (Python). No copiar de DawerTech.
- El PR al repo infra lo sube el usuario (cuando prefiera; ControlPagos no depende de él porque el workflow reutilizable `@v1` no cambió).
- **Git:** los agentes no hacen commit ni push; el usuario usa GitHub Desktop.

**Hecho**
- **PostgreSQL:**
  - `psycopg` y normalización de `postgresql://` a `+psycopg`.
  - Pool limitado a 16 conexiones en el peor caso.
  - Corregido el bug de las secuencias tras importar con ids explícitos (`reset_sequences`).
  - `bd.json` importado en el PG local: 42/9/0/10/3/0, ids idénticos y sin desfase entre modelos y migraciones.
- **Eliminado:**
  - `iniciar.bat`, el `debug=True` de `wsgi.py`, los scripts de ADB y la sección de PythonAnywhere del README.
  - El endpoint y el botón de copia SQLite (`/api/backup/database`, `backup_service.py`), porque exponían hashes y no funcionan en PG.
- **Seguridad:**
  - Rate limit 5/min y 30/h por IP en el login y en el login por dispositivo.
  - `ProxyFix`.
  - `SECRET_KEY` obligatoria.
  - Validación de longitud y de booleanos estricta.
  - `changepassword` revoca los dispositivos.
  - Login en tiempo constante para usuarios inexistentes.
  - `/health`.
- **Móvil:**
  - `server.url` pasa a `https://controlpagos.cfd`.
  - `@capacitor/app` y overlay de actualización obligatoria en `native-bridge`.
  - Firma release por variables de entorno.
  - `versionCode 2`.
- **Infra:**
  - Dockerfile, `.dockerignore`, `deploy/deploy-dev` y `deploy/deploy-produccion` adaptados de las plantillas.
  - Workflows `deploy.yml` (Pruebas → Imagen → Desplegar) y `apk.yml` (tag `app-v*`).
  - Verificado en local: `vps-check` OK, hadolint OK, Trivy 0 críticas, imagen de 256 MB, unos 116 MiB en reposo.
- **Tests:** 31 pytest (en SQLite y en PG) + 16 bun.
- Plan completo de la migración: `~/.claude/plans/mira-tengo-un-proyecto-expressive-dolphin.md` (en el PC del usuario).

## 2026-10-14 — Refactor a Python

- Merge del PR #1 (`refactor/to_python`): el backend pasa de Node + `db.json` a Flask + SQLAlchemy + Alembic sobre SQLite, con login por sesión, CSRF y credenciales de dispositivo (huella/PIN) guardadas como hash.

## 2026-03 a 2026-09 — Antes del refactor

- App en PythonAnywhere con un JSON como base de datos.
- Se quitaron la integración con WhatsApp y los campos de teléfono.
- npm → bun para los tests de JS.
