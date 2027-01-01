package app.vercel.tahanodaichien

import android.app.Activity
import android.app.AlertDialog
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.*
import android.webkit.*
import android.widget.*
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.NoCredentialException
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential

class MainActivity : Activity() {
    private val host = "tahanodaichien.vercel.app"
    private val bundledImage = Regex("""/media/[A-Za-z0-9_-]+[.][a-f0-9]{12}[.]webp""")
    private val home = "https://$host/"
    private lateinit var root: FrameLayout
    private var browser: WebView? = null
    private var error = false

    private var googlePending = false

    // Only the top-level Tahano origin may request the Android account picker.
    private fun enableGoogle(web: WebView) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        WebViewCompat.addWebMessageListener(web, "TahanoGoogle", setOf("https://$host")) {
            view, message, origin, main, reply ->
            if (!main || !trusted(origin) || view !== browser || message.data != "login") return@addWebMessageListener
            if (googlePending) {
                reply.postMessage("busy")
                return@addWebMessageListener
            }
            googlePending = true
            fun finishLogin(response: String) {
                googlePending = false
                if (view === browser && view.url?.let { trusted(Uri.parse(it)) } == true) reply.postMessage(response)
            }
            try {
                val client = "342232674057-j6844cgg5l90r8hqf5ohut74rirdrh2a.apps.googleusercontent.com"
                val option = GetSignInWithGoogleOption.Builder(client).build()
                val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
                CredentialManager.create(this).getCredentialAsync(this, request, null,
                    java.util.concurrent.Executor { runOnUiThread(it) },
                    object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
                        override fun onResult(result: GetCredentialResponse) {
                            val token = runCatching { GoogleIdTokenCredential.createFrom(result.credential.data).idToken }.getOrNull()
                            finishLogin(token ?: "error")
                        }
                        override fun onError(e: GetCredentialException) {
                            finishLogin(when (e) {
                                is GetCredentialCancellationException -> "cancel"
                                is NoCredentialException -> "missing"
                                else -> "error"
                            })
                        }
                    })
            } catch (_: Exception) { finishLogin("error") }
        }
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        root = FrameLayout(this)
        setContentView(root)
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            root.setOnApplyWindowInsetsListener { v, bars ->
                val safe = bars.getInsets(WindowInsets.Type.displayCutout() or WindowInsets.Type.systemBars())
                v.setPadding(safe.left,safe.top,safe.right,safe.bottom)
                WindowInsets.CONSUMED
            }
        }
        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { handleBack() }
        }
        openGame()
    }

    @Suppress("DEPRECATION")
    override fun onWindowFocusChanged(focus: Boolean) {
        super.onWindowFocusChanged(focus)
        if (!focus) return
        if (Build.VERSION.SDK_INT >= 30) {
            window.insetsController?.apply {
                systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                hide(WindowInsets.Type.systemBars())
            }
        } else window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
            View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
    }

    private fun panel(message: String, retry: Boolean) {
        while (root.childCount > (if (browser == null) 0 else 1)) root.removeViewAt(root.childCount-1)
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.rgb(9,21,41))
            isClickable = true
        }
        val size = (68*resources.displayMetrics.density).toInt()
        box.addView(ImageView(this).apply { setImageResource(R.drawable.brand) },size,size)
        box.addView(TextView(this).apply {
            text = message
            gravity = Gravity.CENTER
            textSize = 17f
            setPadding(32,24,32,24)
        })
        if (retry) box.addView(Button(this).apply {
            text = "Thử lại"
            setOnClickListener { openGame() }
        })
        root.addView(box)
    }

    private fun fail(message: String) {
        error = true
        panel(message,true)
    }

    private fun trusted(uri: Uri) = uri.scheme == "https" && uri.host == host &&
        uri.userInfo == null && (uri.port == -1 || uri.port == 443)

    @Suppress("SetJavaScriptEnabled")
    private fun openGame() {
        root.removeAllViews()
        browser?.destroy()
        browser = null
        error = false
        val web = try { WebView(this) } catch (_: RuntimeException) {
            fail("Hãy cài đặt hoặc cập nhật Android System WebView rồi thử lại.")
            return
        }
        browser = web
        root.addView(web)
        panel("Đang mở Tahano Đại Chiến…",false)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString += " TahanoAndroid/3"
        }
        enableGoogle(web)
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
                if (req.isForMainFrame && req.hasGesture() && req.url.toString()=="tahano://landscape" &&
                    view.url?.let { trusted(Uri.parse(it)) } == true) {
                    requestedOrientation = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    return true
                }
                return !trusted(req.url)
            }
            override fun shouldInterceptRequest(view: WebView, req: WebResourceRequest): WebResourceResponse? {
                val uri = req.url
                // Firebase Auth and token refresh are subrequests only. Never navigate away from the game.
                if (!req.isForMainFrame && uri.scheme == "https" && uri.userInfo == null &&
                    (uri.port == -1 || uri.port == 443) &&
                    (uri.host == "identitytoolkit.googleapis.com" || uri.host == "securetoken.googleapis.com")) return null
                if (!trusted(uri)) return WebResourceResponse("text/plain","utf-8",null)
                // Only exact content-addressed images ship locally. New hashes use HTTPS.
                val path = req.url.encodedPath ?: return null
                if (req.method != "GET" || !bundledImage.matches(path)) return null
                return try {
                    WebResourceResponse("image/webp", null, assets.open(path.drop(1)))
                } catch (_: java.io.IOException) {
                    null
                }
            }
            override fun onReceivedError(view: WebView, req: WebResourceRequest, err: WebResourceError) {
                if (view === browser && req.isForMainFrame) fail("Không thể mở game. Kiểm tra kết nối Internet rồi thử lại.")
            }
            override fun onReceivedHttpError(view: WebView, req: WebResourceRequest, res: WebResourceResponse) {
                if (view === browser && req.isForMainFrame) fail("Máy chủ chưa sẵn sàng. Mã lỗi ${res.statusCode}.")
            }
            override fun onPageFinished(view: WebView, url: String) {
                if (view !== browser || error || !trusted(Uri.parse(url))) return
                view.evaluateJavascript("typeof window.tahanoBack === 'function'") { ok ->
                    if (view !== browser || error) return@evaluateJavascript
                    if (ok != "true") fail("Không tải đủ dữ liệu game. Kiểm tra mạng hoặc cập nhật WebView.")
                    else {
                        if (root.childCount > 1) root.removeViewAt(1)
                        view.requestFocus()
                    }
                }
            }
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                if (view === browser) {
                    root.removeView(view)
                    browser = null
                    view.destroy()
                    fail("Phiên chơi đã dừng. Hãy mở lại game.")
                }
                return true
            }
        }
        web.loadUrl(home)
        root.postDelayed({
            if (browser === web && root.childCount>1 && !error && !isDestroyed) {
                web.stopLoading()
                fail("Kết nối quá chậm. Kiểm tra Internet rồi thử lại.")
            }
        },45000)
    }

    private fun confirmExit() {
        if (!isFinishing && !isDestroyed) AlertDialog.Builder(this).setMessage("Thoát Tahano Đại Chiến?")
            .setNegativeButton("Ở lại",null).setPositiveButton("Thoát") { _,_ -> finish() }.show()
    }

    @Deprecated("Android 12 and earlier")
    override fun onBackPressed() = handleBack()

    private fun handleBack() {
        val web = browser
        if (web == null || error) confirmExit()
        else web.evaluateJavascript("window.tahanoBack?.()") { if (it != "true") confirmExit() }
    }

    override fun onPause() {
        browser?.evaluateJavascript("window.tahanoPause?.()",null)
        browser?.onPause()
        super.onPause()
    }
    override fun onResume() {
        super.onResume()
        browser?.onResume()
    }
    override fun onDestroy() {
        root.removeAllViews()
        browser?.destroy()
        browser = null
        super.onDestroy()
    }
}
