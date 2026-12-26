import { App } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const ReceiptImage = registerPlugin('ReceiptImage');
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

function showUpdateRequired(downloadUrl) {
  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'update-title');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#0b0f19;color:#e5e7eb;font-family:system-ui,sans-serif;text-align:center';
  overlay.innerHTML = `
    <div style="max-width:360px">
      <h1 id="update-title" style="font-size:1.4rem;margin:0 0 12px">Actualiza ControlPagos</h1>
      <p style="margin:0 0 24px;line-height:1.5">Hay una versión nueva de la app. Descárgala e instálala para seguir usándola; tus datos están en el servidor y no se pierden.</p>
      <button type="button" style="width:100%;padding:14px;border:0;border-radius:12px;background:#10b981;color:#fff;font-size:1rem;font-weight:600">Descargar actualización</button>
    </div>`;
  // Capacitor abre los dominios externos (GitHub) en el navegador del sistema.
  overlay.querySelector('button').addEventListener('click', () => { window.location.href = downloadUrl; });
  document.body.appendChild(overlay);
  overlay.querySelector('button').focus();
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
