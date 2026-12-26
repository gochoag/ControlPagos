package com.controlpagos.app;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.net.Uri;
import androidx.core.app.ShareCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

// Copia y comparte las imágenes del recibo. El WebView no deja copiar imágenes desde la web.
@CapacitorPlugin(name = "ReceiptImage")
public class ReceiptImagePlugin extends Plugin {

    @PluginMethod
    public void copy(PluginCall call) {
        try {
            ClipData clip = ClipData.newUri(getContext().getContentResolver(), "Recibo", contentUri(call.getString("uri")));
            ((ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(clip);
            call.resolve();
        } catch (Exception ex) {
            call.reject("No se pudo copiar la imagen", ex);
        }
    }

    @PluginMethod
    public void share(PluginCall call) {
        try {
            ShareCompat.IntentBuilder share = new ShareCompat.IntentBuilder(getActivity())
                .setType("image/png")
                .setText(call.getString("text"))
                .setChooserTitle(call.getString("dialogTitle"));
            for (Object fileUrl : call.getArray("uris").toList()) {
                share.addStream(contentUri((String) fileUrl));
            }
            share.startChooser();
            call.resolve();
        } catch (Exception ex) {
            call.reject("No se pudo compartir la imagen", ex);
        }
    }

    private Uri contentUri(String fileUrl) {
        File file = new File(Uri.parse(fileUrl).getPath());
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
    }
}
