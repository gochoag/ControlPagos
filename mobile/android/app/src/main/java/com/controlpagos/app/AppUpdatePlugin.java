package com.controlpagos.app;

import android.content.Intent;
import android.content.pm.PackageInfo;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

// Abre el instalador de Android con el APK ya descargado. Android pide el permiso y comprueba la firma.
@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    @PluginMethod
    public void install(PluginCall call) {
        try {
            File apk = new File(call.getString("path"));
            String ownPackage = getContext().getPackageName();
            // La web no puede usar esto para instalar otra app, y una descarga dañada no llega al instalador.
            PackageInfo info = getContext().getPackageManager().getPackageArchiveInfo(apk.getPath(), 0);
            if (info == null || !ownPackage.equals(info.packageName)) {
                call.reject("El archivo no es una actualización de esta app");
                return;
            }
            Intent installer = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(
                    FileProvider.getUriForFile(getContext(), ownPackage + ".fileprovider", apk),
                    "application/vnd.android.package-archive"
                )
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(installer);
            call.resolve();
        } catch (Exception ex) {
            call.reject("No se pudo abrir el instalador", ex);
        }
    }
}
