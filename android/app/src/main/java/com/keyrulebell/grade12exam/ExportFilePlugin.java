package com.keyrulebell.grade12exam;

import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * Writes an exported file to the device's public Downloads folder.
 *
 * The web layer cannot do this on its own: inside the Android WebView a blob
 * download has no handler, so the click is dropped and the student is told the
 * export worked when no file was written. This plugin takes the content, writes
 * it to Downloads and reports the real result, so the app can say what
 * actually happened.
 */
@CapacitorPlugin(name = "ExportFile")
public class ExportFilePlugin extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        String fileName = call.getString("fileName");
        String content = call.getString("content");
        String mimeType = call.getString("mimeType");
        if (mimeType == null || mimeType.trim().isEmpty()) {
            mimeType = "application/octet-stream";
        }

        if (fileName == null || fileName.trim().isEmpty()) {
            call.reject("fileName is required");
            return;
        }
        if (content == null) {
            call.reject("content is required");
            return;
        }

        String safeName = safeFileName(fileName);
        byte[] bytes;
        try {
            bytes = Base64.decode(content, Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            call.reject("The file content could not be decoded");
            return;
        }

        try {
            Uri uri;
            String location;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                values.put(MediaStore.Downloads.IS_PENDING, 1);
                uri = getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.reject("The system refused to create the file");
                    return;
                }
                try (OutputStream out = getContext().getContentResolver().openOutputStream(uri)) {
                    if (out == null) {
                        call.reject("The file could not be opened for writing");
                        return;
                    }
                    out.write(bytes);
                }
                values.clear();
                values.put(MediaStore.Downloads.IS_PENDING, 0);
                getContext().getContentResolver().update(uri, values, null, null);
                location = "Downloads/" + safeName;
            } else {
                File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (!dir.exists() && !dir.mkdirs()) {
                    call.reject("The Downloads folder could not be created");
                    return;
                }
                File file = new File(dir, safeName);
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(bytes);
                }
                uri = Uri.fromFile(file);
                location = file.getAbsolutePath();
            }

            JSObject result = new JSObject();
            result.put("saved", true);
            result.put("name", safeName);
            result.put("location", location);
            result.put("uri", uri.toString());
            result.put("bytes", bytes.length);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("The file could not be saved: " + e.getMessage(), e);
        }
    }

    private String safeFileName(String name) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < name.length(); i++) {
            char c = name.charAt(i);
            boolean bad = c == '/' || c == ':' || c == '*' || c == '?' || c == '"'
                || c == '<' || c == '>' || c == '|' || c == 92;
            out.append(bad ? '_' : c);
        }
        String safe = out.toString().trim();
        return safe.isEmpty() ? "export" : safe;
    }
}