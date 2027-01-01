package com.garbagetron.packlab;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.IOException;

/** Shows the game from the app's own assets, clear of the system bars and the camera cutout. */
public class Main extends Activity {
  private WebView web;

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    web.setBackgroundColor(0xff34322e);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true); // localStorage holds the saved game
    web.addJavascriptInterface(new Phone(), "Phone"); // only ever loads the app's own pages

    // WebView ignores its own padding, so the frame around it takes the insets.
    FrameLayout frame = new FrameLayout(this);
    frame.setBackgroundColor(0xff1d1b19);
    frame.addView(web);
    // Draw edge to edge on every version, so that the insets always arrive here in full.
    frame.setSystemUiVisibility(
        View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    frame.setOnApplyWindowInsetsListener(
        new View.OnApplyWindowInsetsListener() {
          @Override
          public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
            v.setPadding(
                Math.max(in.getSystemWindowInsetLeft(), cutout(in, "getSafeInsetLeft")),
                Math.max(in.getSystemWindowInsetTop(), cutout(in, "getSafeInsetTop")),
                Math.max(in.getSystemWindowInsetRight(), cutout(in, "getSafeInsetRight")),
                Math.max(in.getSystemWindowInsetBottom(), cutout(in, "getSafeInsetBottom")));
            return in.consumeSystemWindowInsets();
          }
        });
    setContentView(frame);
    web.loadUrl("file:///android_asset/index.html");
  }

  /** What the page can ask of the phone. Its calls arrive on another thread. */
  private class Phone {
    /** Opens Android's share sheet with a run's log as a text file. */
    @JavascriptInterface
    public void share(final String text) {
      runOnUiThread(
          new Runnable() {
            @Override
            public void run() {
              shareRun(text);
            }
          });
    }
  }

  private void shareRun(String text) {
    try {
      RunFile.write(this, text);
    } catch (IOException e) {
      Toast.makeText(this, "Couldn't write the run to a file", Toast.LENGTH_LONG).show();
      return;
    }
    Intent send = new Intent(Intent.ACTION_SEND);
    send.setType(RunFile.TYPE);
    send.putExtra(Intent.EXTRA_STREAM, RunFile.AT);
    send.putExtra(Intent.EXTRA_SUBJECT, "Garbagetron run");
    // The share sheet passes on leave to read the file only if it is in the clip data too
    send.setClipData(ClipData.newRawUri(RunFile.NAME, RunFile.AT));
    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    startActivity(Intent.createChooser(send, "Share run"));
  }

  /** Camera cutout inset in pixels. Reflection, because build-apk.sh compiles against API 23. */
  private static int cutout(WindowInsets in, String side) {
    if (Build.VERSION.SDK_INT < 28) return 0;
    try {
      Object c = WindowInsets.class.getMethod("getDisplayCutout").invoke(in);
      return c == null ? 0 : (Integer) c.getClass().getMethod(side).invoke(c);
    } catch (Exception e) {
      return 0;
    }
  }

  @Override
  public void onBackPressed() {
    web.evaluateJavascript(
        "window.onBack?onBack():false",
        new ValueCallback<String>() {
          @Override
          public void onReceiveValue(String handled) {
            if (!"true".equals(handled)) finish();
          }
        });
  }

  @Override
  protected void onDestroy() {
    web.destroy();
    super.onDestroy();
  }
}
