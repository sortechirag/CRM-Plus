package com.crmplus.app.data.remote

import com.crmplus.app.data.local.SessionManager
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

class NetworkClient(private val sessionManager: SessionManager) {

    @Volatile
    private var cachedBaseUrl: String? = null

    @Volatile
    private var cachedService: CrmApiService? = null

    private val authInterceptor = Interceptor { chain ->
        val original = chain.request()
        val token = sessionManager.accessToken
        val builder = original.newBuilder()
            .header("Accept", "application/json")
        if (!token.isNullOrBlank()) {
            builder.header("Authorization", "Bearer $token")
        }
        chain.proceed(builder.build())
    }

    private val loggingInterceptor = HttpLoggingInterceptor().apply {
        level = HttpLoggingInterceptor.Level.BASIC
    }

    private val okHttpClient: OkHttpClient = OkHttpClient.Builder()
        .addInterceptor(authInterceptor)
        .addInterceptor(loggingInterceptor)
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .writeTimeout(25, TimeUnit.SECONDS)
        .build()

    fun getApiService(): CrmApiService {
        val currentUrl = sessionManager.baseUrl
        val existing = cachedService
        if (existing != null && cachedBaseUrl == currentUrl) {
            return existing
        }
        synchronized(this) {
            val recheckUrl = sessionManager.baseUrl
            if (cachedService == null || cachedBaseUrl != recheckUrl) {
                val retrofit = Retrofit.Builder()
                    .baseUrl(recheckUrl)
                    .client(okHttpClient)
                    .addConverterFactory(GsonConverterFactory.create())
                    .build()
                cachedBaseUrl = recheckUrl
                cachedService = retrofit.create(CrmApiService::class.java)
            }
            return cachedService!!
        }
    }
}
