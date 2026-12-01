package com.caloriebuddy.app.data.local

import android.content.Context
import com.caloriebuddy.app.BuildConfig

class TokenStore(context: Context) {
    private val prefs = context.getSharedPreferences("caloriebuddy_prefs", Context.MODE_PRIVATE)

    fun getToken(): String? = prefs.getString(KEY_TOKEN, null)

    fun saveToken(token: String) {
        prefs.edit().putString(KEY_TOKEN, token).apply()
    }

    fun clearToken() {
        prefs.edit().remove(KEY_TOKEN).apply()
    }

    fun getBaseUrl(): String {
        val raw = prefs.getString(KEY_BASE_URL, BuildConfig.DEFAULT_BASE_URL)
            ?: BuildConfig.DEFAULT_BASE_URL
        return if (raw.endsWith("/")) raw else "$raw/"
    }

    fun saveBaseUrl(url: String) {
        val trimmed = url.trim()
        val normalized = if (trimmed.endsWith("/")) trimmed else "$trimmed/"
        prefs.edit().putString(KEY_BASE_URL, normalized).apply()
    }

    companion object {
        private const val KEY_TOKEN = "access_token"
        private const val KEY_BASE_URL = "api_base_url"
    }
}
