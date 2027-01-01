package com.garbagetron.packlab;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.widget.FrameLayout;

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
