package com.caloriebuddy.app.data.remote

import com.caloriebuddy.app.data.local.TokenStore
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object RetrofitClient {

    @Volatile
    private var cachedBaseUrl: String? = null

    @Volatile
    private var cachedApi: CalorieBuddyApi? = null

    fun getApi(tokenStore: TokenStore): CalorieBuddyApi {
        val baseUrl = tokenStore.getBaseUrl()
        val existing = cachedApi
        if (existing != null && cachedBaseUrl == baseUrl) {
            return existing
        }

        val authInterceptor = Interceptor { chain ->
            val requestBuilder = chain.request().newBuilder()
            tokenStore.getToken()?.let { token ->
                requestBuilder.addHeader("Authorization", "Bearer $token")
            }
            chain.proceed(requestBuilder.build())
        }

        val logging = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BASIC
        }

        val client = OkHttpClient.Builder()
            .addInterceptor(authInterceptor)
            .addInterceptor(logging)
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()

        val api = Retrofit.Builder()
            .baseUrl(baseUrl)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(CalorieBuddyApi::class.java)

        cachedBaseUrl = baseUrl
        cachedApi = api
        return api
    }

    fun reset() {
        cachedBaseUrl = null
        cachedApi = null
    }
}
