package de.roomdeck.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.Locale;

/**
 * Read-only provider for exported design files and the downloaded helper APK.
 * Files are served only from two app-private folders and only through
 * temporary URI grants attached to an Intent.
 */
public class ExportProvider extends ContentProvider {
    private static final String AUTHORITY = "de.roomdeck.app.files";
    private static final String EXPORT_DIR = "export";
    private static final String HELPER_DIR = "helper";

    public static Uri uriForExport(Context context, String name) {
        return new Uri.Builder().scheme("content").authority(AUTHORITY)
                .appendPath(EXPORT_DIR).appendPath(name).build();
    }

    public static Uri uriForHelper(Context context, String name) {
        return new Uri.Builder().scheme("content").authority(AUTHORITY)
                .appendPath(HELPER_DIR).appendPath(name).build();
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    private File resolve(Uri uri) throws FileNotFoundException {
        Context context = getContext();
        if (context == null || uri == null || uri.getPathSegments() == null
                || uri.getPathSegments().size() != 2) {
            throw new FileNotFoundException("Ungültiger Pfad.");
        }
        String bucket = uri.getPathSegments().get(0);
        String name = uri.getPathSegments().get(1);
        if (name == null || name.isEmpty() || !name.matches("[A-Za-z0-9._-]+")) {
            throw new FileNotFoundException("Ungültiger Dateiname.");
        }
        File root;
        if (EXPORT_DIR.equals(bucket)) {
            root = new File(context.getCacheDir(), "exports");
        } else if (HELPER_DIR.equals(bucket)) {
            root = new File(context.getFilesDir(), "helper");
        } else {
            throw new FileNotFoundException("Unbekannter Ordner.");
        }
        File file;
        try {
            File canonicalRoot = root.getCanonicalFile();
            file = new File(canonicalRoot, name).getCanonicalFile();
            if (!file.getParentFile().equals(canonicalRoot)) {
                throw new FileNotFoundException("Pfad verlässt den Freigabeordner.");
            }
        } catch (Exception e) {
            throw new FileNotFoundException("Pfad konnte nicht geprüft werden.");
        }
        if (!file.isFile()) throw new FileNotFoundException("Datei nicht gefunden.");
        return file;
    }

    @Override
    public String getType(Uri uri) {
        String name = uri == null || uri.getLastPathSegment() == null
                ? "" : uri.getLastPathSegment().toLowerCase(Locale.ROOT);
        if (name.endsWith(".apk")) return "application/vnd.android.package-archive";
        if (name.endsWith(".json")) return "application/json";
        if (name.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (mode != null && !"r".equals(mode)) throw new FileNotFoundException("Nur Lesen erlaubt.");
        File file = resolve(uri);
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        if (projection == null || projection.length == 0) {
            projection = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        }
        MatrixCursor cursor = new MatrixCursor(projection, 1);
        try {
            File file = resolve(uri);
            Object[] row = new Object[projection.length];
            for (int i = 0; i < projection.length; i++) {
                if (OpenableColumns.DISPLAY_NAME.equals(projection[i])) row[i] = file.getName();
                else if (OpenableColumns.SIZE.equals(projection[i])) row[i] = file.length();
                else row[i] = null;
            }
            cursor.addRow(row);
        } catch (Exception ignored) {
            cursor.close();
            return null;
        }
        return cursor;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
