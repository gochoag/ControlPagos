import { App } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const ReceiptImage = registerPlugin('ReceiptImage');
const AppUpdate = registerPlugin('AppUpdate');
const isNativeAndroid = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

window.NativeApp = {
  isNativeAndroid,

  async localAuthAvailable() {
    if (!isNativeAndroid()) return false;
    const info = await BiometricAuth.checkBiometry();
    return Boolean(info.isAvailable || info.deviceIsSecure);
  },

  async authenticate() {
    if (!isNativeAndroid()) throw new Error('Autenticación local no disponible');
    await BiometricAuth.authenticate({
      reason: 'Acceder a tus datos de ControlPagos',
      allowDeviceCredential: true,
      androidTitle: 'Desbloquear ControlPagos',
      androidSubtitle: 'Usa tu huella o el PIN del teléfono',
      androidConfirmationRequired: false,
      androidBiometryStrength: 1,
    });
  },

  secureGet(key) {
    return SecureStorage.get(key);
  },

  secureSet(key, value) {
    return SecureStorage.set(key, value);
  },

  secureRemove(key) {
    return SecureStorage.remove(key);
  },

  // Devuelve false si se cierra el menú sin elegir una app.
  async saveAndShareFile(filename, base64Data, { text, dialogTitle } = {}) {
    if (!isNativeAndroid()) throw new Error('Guardado nativo no disponible');
    const { uri } = await writeToCache(filename, base64Data);
    try {
      await Share.share({ title: filename, text, files: [uri], dialogTitle });
      return true;
    } catch (error) {
      // Cancelar o tocar dos veces no es un fallo.
      if (/cancell?ed|in progress/i.test(error?.message)) return false;
      throw error;
    }
  },

  async copyImage(filename, base64Data) {
    const { uri } = await writeToCache(filename, base64Data);
    await ReceiptImage.copy({ uri });
  },

  // El plugin Share envía varios archivos como */*; aquí van como imágenes para que WhatsApp las trate como fotos.
  async shareImages(images, { text, dialogTitle }) {
    const saved = await Promise.all(images.map(({ filename, data }) => writeToCache(filename, data)));
    await ReceiptImage.share({ uris: saved.map(({ uri }) => uri), text, dialogTitle });
  },
};

function writeToCache(path, data) {
  return Filesystem.writeFile({ path, data, directory: Directory.Cache });
}

// Atrás hace lo mismo que Esc: cierra lo que esté abierto antes de cambiar de página.
if (isNativeAndroid()) {
  App.addListener('backButton', ({ canGoBack }) => {
    const nothingOpen = document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    if (nothingOpen && canGoBack) window.history.back();
  });
}

// Un APK sin el plugin App (anterior a la build 2) cuenta como build 0: también debe actualizarse.
async function installedBuild() {
  try {
    return Number((await App.getInfo()).build) || 0;
  } catch {
    return 0;
  }
}

async function downloadUpdate(url, onProgress) {
  const listener = await Filesystem.addListener('progress', onProgress);
  try {
    // shortcut: downloadFile está obsoleto desde Filesystem 7.1; si lo retiran, pasar a @capacitor/file-transfer.
    const { path } = await Filesystem.downloadFile({
      url, path: 'controlpagos.apk', directory: Directory.Cache, progress: true, connectTimeout: 15000, readTimeout: 30000,
    });
    return path;
  } finally {
    listener.remove();
  }
}

function showUpdateRequired(downloadUrl) {
  // Los APK anteriores al 3 no saben instalar: descargan con el navegador del sistema.
  const canInstall = Capacitor.isPluginAvailable('AppUpdate');
  const screen = document.createElement('section');
  screen.className = 'update-screen';
  screen.tabIndex = -1;
  screen.setAttribute('role', 'alertdialog');
  screen.setAttribute('aria-modal', 'true');
  screen.setAttribute('aria-labelledby', 'update-title');
  screen.setAttribute('aria-describedby', 'update-text');
  screen.innerHTML = `
    <div class="auth-plate">
      <div class="auth-band"><h1 id="update-title" class="auth-band-title"><i class="fa-solid fa-wallet amt-accent" aria-hidden="true"></i>Hay una versión nueva</h1></div>
      <div class="auth-body">
        <p id="update-text" class="update-text" role="status"></p>
        <button type="button" class="btn-primary update-btn"><span></span></button>
      </div>
    </div>`;
  const text = screen.querySelector('#update-text');
  const button = screen.querySelector('button');
  const label = button.firstElementChild;
  let apk = null;

  function show(message, action, { busy = false, error = false } = {}) {
    text.textContent = message;
    text.classList.toggle('is-error', error);
    label.textContent = action;
    button.setAttribute('aria-disabled', busy);
  }

  function showProgress({ bytes, contentLength }) {
    const mb = (value) => (value / 1048576).toFixed(1).replace('.', ',');
    button.style.setProperty('--progress', contentLength ? bytes / contentLength : 0);
    label.textContent = contentLength ? `Descargando ${mb(bytes)} de ${mb(contentLength)} MB` : `Descargando ${mb(bytes)} MB`;
  }

  async function update() {
    if (button.getAttribute('aria-disabled') === 'true') return;
    if (!canInstall) {
      window.location.href = downloadUrl;
      return;
    }
    try {
      if (!apk) {
        button.style.setProperty('--progress', 0);
        show('Descargando la versión nueva. No cierres la app.', 'Descargando…', { busy: true });
        apk = await downloadUpdate(downloadUrl, showProgress);
      }
      show('Descarga lista. Confirma la instalación cuando Android lo pregunte. Si pide permiso para instalar apps, actívalo y vuelve aquí.', 'Instalar');
      await AppUpdate.install({ path: apk });
    } catch {
      apk = null;
      show('No se pudo descargar la versión nueva. Revisa tu conexión e inténtalo otra vez.', 'Reintentar', { error: true });
    }
  }

  if (canInstall) show('Instálala para seguir usando ControlPagos. Tus datos no se tocan: están en el servidor.', 'Actualizar');
  else show('Esta vez se descarga con el navegador: al terminar, abre el archivo para instalarlo. Las próximas se instalarán desde aquí.', 'Descargar');
  button.addEventListener('click', update);
  document.body.appendChild(screen);
  screen.focus();
}

async function checkForRequiredUpdate() {
  if (!isNativeAndroid()) return;
  try {
    const response = await fetch('/api/app/version', { cache: 'no-store' });
    if (!response.ok) return;
    const { minBuild, downloadUrl } = await response.json();
    if ((await installedBuild()) < minBuild) showUpdateRequired(downloadUrl);
  } catch {
    // Sin conexión: no se bloquea; se comprueba en el siguiente arranque.
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', checkForRequiredUpdate);
} else {
  checkForRequiredUpdate();
}
