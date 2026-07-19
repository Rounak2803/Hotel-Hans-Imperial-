package com.example.waiterapp

import android.content.Context
import android.os.Bundle
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.example.waiterapp.theme.WaiterAppTheme

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    setContent {
      WaiterAppTheme {
        Surface(
          modifier = Modifier.fillMaxSize(),
          color = MaterialTheme.colorScheme.background
        ) {
          WaiterAppScreen(this)
        }
      }
    }
  }
}

@Composable
fun WaiterAppScreen(activity: ComponentActivity) {
  val sharedPref = activity.getSharedPreferences("WaiterAppPrefs", Context.MODE_PRIVATE)
  
  var savedUrl by remember { mutableStateOf(sharedPref.getString("server_url", "") ?: "") }
  var currentInputUrl by remember { mutableStateOf(savedUrl.ifEmpty { "http://10.209.109.115:8000/waiter.html" }) }
  var isSettingsOpen by remember { mutableStateOf(savedUrl.isEmpty()) }
  
  if (isSettingsOpen) {
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(24.dp),
      verticalArrangement = Arrangement.Center,
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      Text(
        text = "Waiter Terminal Connection",
        style = MaterialTheme.typography.headlineMedium,
        modifier = Modifier.padding(bottom = 8.dp)
      )
      Text(
        text = "Enter the server URL to connect. Make sure your phone is connected to the same Wi-Fi network as the server.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(bottom = 24.dp)
      )
      
      OutlinedTextField(
        value = currentInputUrl,
        onValueChange = { currentInputUrl = it },
        label = { Text("Server URL") },
        placeholder = { Text("http://192.168.1.10:8000/waiter.html") },
        singleLine = true,
        modifier = Modifier
          .fillMaxWidth()
          .padding(bottom = 16.dp)
      )
      
      Button(
        onClick = {
          val url = currentInputUrl.trim()
          if (url.isNotEmpty()) {
            sharedPref.edit().putString("server_url", url).apply()
            savedUrl = url
            isSettingsOpen = false
          }
        },
        modifier = Modifier.fillMaxWidth()
      ) {
        Text("Connect")
      }
    }
  } else {
    Box(modifier = Modifier.fillMaxSize()) {
      AndroidView(
        factory = { context ->
          WebView(context).apply {
            webViewClient = object : WebViewClient() {
              @Deprecated("Deprecated in Java")
              override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                return false
              }
            }
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            settings.cacheMode = WebSettings.LOAD_NO_CACHE
            loadUrl(savedUrl)
          }
        },
        update = { webView ->
          // Force load the URL if it changed or if settings just closed
          val currentUrl = webView.url ?: ""
          if (currentUrl != savedUrl && savedUrl.isNotEmpty()) {
            webView.loadUrl(savedUrl)
          }
        },
        modifier = Modifier.fillMaxSize()
      )
      
      IconButton(
        onClick = { isSettingsOpen = true },
        modifier = Modifier
          .align(Alignment.TopEnd)
          .safeDrawingPadding()
          .padding(8.dp)
          .background(Color.Black.copy(alpha = 0.4f), shape = MaterialTheme.shapes.small)
      ) {
        Text("⚙️", color = Color.White)
      }
    }
  }
}
