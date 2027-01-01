package com.garbagetron.packlab;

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
import java.io.FileOutputStream;
import java.io.IOException;

/** Hands the log of a shared run to the app the player picked. It holds that one file, and can only be read. */
public class RunFile extends ContentProvider {
  static final String NAME = "garbagetron-run.txt";
  static final String TYPE = "text/plain";
  static final Uri AT = Uri.parse("content://com.garbagetron.packlab.run/" + NAME);

  private static File file(Context c) {
    return new File(c.getCacheDir(), NAME);
  }

  static void write(Context c, String text) throws IOException {
    try (FileOutputStream out = new FileOutputStream(file(c))) {
      out.write(text.getBytes("UTF-8"));
    }
  }

  @Override
  public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
    if (!AT.equals(uri) || !"r".equals(mode)) throw new FileNotFoundException(uri + " " + mode);
    return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
  }

  /** The file's name and size, which the other app asks for. */
  @Override
  public Cursor query(Uri uri, String[] columns, String where, String[] args, String order) {
    String[] names =
        columns != null ? columns : new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
    MatrixCursor found = new MatrixCursor(names, 1);
    if (!AT.equals(uri)) return found;
    Object[] row = new Object[names.length];
    for (int i = 0; i < names.length; i++) {
      if (OpenableColumns.DISPLAY_NAME.equals(names[i])) row[i] = NAME;
      else if (OpenableColumns.SIZE.equals(names[i])) row[i] = file(getContext()).length();
    }
    found.addRow(row);
    return found;
  }

  @Override
  public boolean onCreate() {
    return true;
  }

  @Override
  public String getType(Uri uri) {
    return AT.equals(uri) ? TYPE : null;
  }

  @Override
  public Uri insert(Uri uri, ContentValues values) {
    return null;
  }

  @Override
  public int update(Uri uri, ContentValues values, String where, String[] args) {
    return 0;
  }

  @Override
  public int delete(Uri uri, String where, String[] args) {
    return 0;
  }
}
