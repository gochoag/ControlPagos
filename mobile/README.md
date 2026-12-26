# App Android de ControlPagos

La app es un WebView (Capacitor) que abre `https://controlpagos.cfd`. La interfaz y la lógica web las sirve el backend, así que se actualizan solas con cada despliegue. Solo hace falta un APK nuevo cuando cambia algo **nativo**: plugins de `package.json`, `capacitor.config.json` (por ejemplo, el dominio) o `android/`.

Incluye desbloqueo con huella/PIN, almacenamiento cifrado con Android Keystore y guardado/compartir nativo de respaldos.

## Actualización obligatoria

Al abrir, la app consulta `GET /api/app/version`. Si su `versionCode` es menor que `minBuild`, muestra una pantalla obligatoria que descarga el APK nuevo de GitHub Releases y abre el instalador de Android, sin salir de la app. Los APK anteriores al 3 no traen el instalador (`AppUpdatePlugin`): descargan con el navegador.

Cuando un cambio nativo exige un APK nuevo, en el **mismo PR**:

1. Sube `versionCode` (entero, lo compara Android) y `versionName` (`X.Y.Z`, da nombre al release) en `android/app/build.gradle`.
2. Iguala `MIN_APP_BUILD` en `controlpagos/config.py` a ese `versionCode`.
3. Haz el merge. No hay que crear tags: el CI compila y firma el APK, publica el release `app-vX.Y.Z` y **después** despliega el servidor que lo exige.

En el PR, el CI comprueba que el APK compila y falla si cambió la parte nativa sin subir la versión.

Si el cambio nativo es opcional (no rompe la app vieja), no subas `MIN_APP_BUILD`.

## Clave de firma (una sola vez)

```powershell
keytool -genkeypair -v -keystore controlpagos-release.jks -alias controlpagos -keyalg RSA -keysize 4096 -validity 10000
```

- Guarda el `.jks` y sus contraseñas en tu gestor de contraseñas **y** fuera del PC. Sin esa clave Android no permite instalar actualizaciones encima de la app.
- Secrets del repositorio en GitHub: `ANDROID_KEYSTORE_B64` (`[Convert]::ToBase64String([IO.File]::ReadAllBytes("controlpagos-release.jks"))`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD`.

## Compilar en local

- APK de depuración: `crear-apk-local.bat` (o `npm run build:debug`) e `instalar-apk.bat` con el teléfono conectado por USB.
- Si cambias `src/native-bridge.js`: `npm run build:bridge` y sube también el archivo generado en `controlpagos/static/js/mobile/`.

Después del primer acceso con contraseña, acepta **Activar huella/PIN**. Puedes revocarlo desde **Más**.
