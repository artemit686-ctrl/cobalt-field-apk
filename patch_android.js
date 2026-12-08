const fs = require('fs');
const mainPath = 'android/app/src/main/java/com/tenebris/cobaltfield/MainActivity.java';

const menuJs = `
(function(){
  if(window.__cfMenu) return;
  window.__cfMenu = true;
  var s = document.createElement('style');
  s.textContent = '#cf-btn{position:fixed;top:10px;left:10px;z-index:999999;background:rgba(15,23,42,0.85);color:#38bdf8;border:1px solid #38bdf8;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:bold;font-family:sans-serif;}#cf-panel{display:none;position:fixed;top:46px;left:10px;z-index:999999;background:#0f172a;color:#fff;border:1px solid #334155;border-radius:10px;padding:12px;width:215px;font-family:sans-serif;font-size:13px;}#cf-panel button{width:100%;margin-top:6px;padding:7px;background:#1e293b;color:#fff;border:1px solid #475569;border-radius:6px;}';
  document.head.appendChild(s);

  var b = document.createElement('div');
  b.id = 'cf-btn';
  b.textContent = '⚙ FPS';
  document.body.appendChild(b);

  var p = document.createElement('div');
  p.id = 'cf-panel';
  p.innerHTML = '<b>Настройки графики</b><div id="cf-fps" style="color:#38bdf8;margin:4px 0">FPS: --</div><button id="cf-low">Низкая (50% • Макс FPS)</button><button id="cf-mid">Средняя (75%)</button><button id="cf-high">Высокая (100%)</button><button id="cf-hide">Скрыть кнопки Spawn</button>';
  document.body.appendChild(p);

  b.onclick = function(){ p.style.display = p.style.display === 'block' ? 'none' : 'block'; };
  function setDpr(v){
    Object.defineProperty(window, 'devicePixelRatio', { get: function(){ return v; }, configurable: true });
    window.dispatchEvent(new Event('resize'));
    p.style.display = 'none';
  }
  document.getElementById('cf-low').onclick = function(){ setDpr(0.5); };
  document.getElementById('cf-mid').onclick = function(){ setDpr(0.75); };
  document.getElementById('cf-high').onclick = function(){ setDpr(1.0); };
  document.getElementById('cf-hide').onclick = function(){
    document.querySelectorAll('nav,header,aside').forEach(function(e){
      if(e.innerText && e.innerText.includes('Like')) e.style.display = 'none';
    });
    p.style.display = 'none';
  };

  var f = 0, l = performance.now();
  function loop(){
    f++;
    var n = performance.now();
    if(n - l >= 1000){
      var el = document.getElementById('cf-fps');
      if(el) el.textContent = 'FPS: ' + f;
      f = 0; l = n;
    }
    requestAnimationFrame(loop);
  }
  loop();
})();
`;

const b64 = Buffer.from(menuJs, 'utf8').toString('base64');

const javaCode = `package com.tenebris.cobaltfield;

import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import com.getcapacitor.BridgeActivity;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setUserAgentString("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36");

        final WebViewClient oldClient = webView.getWebViewClient();
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.contains("spawn.co")) {
                    Map<String, String> headers = new HashMap<>();
                    headers.put("X-Requested-With", "");
                    view.loadUrl(url, headers);
                    return true;
                }
                return oldClient != null && oldClient.shouldOverrideUrlLoading(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (oldClient != null) oldClient.onPageFinished(view, url);
                if (url.contains("spawn.co")) {
                    String loader = "eval(decodeURIComponent(escape(atob('${b64}'))));";
                    view.evaluateJavascript(loader, null);
                }
            }
        });
    }
}
`;
fs.writeFileSync(mainPath, javaCode);
