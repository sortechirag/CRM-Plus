package com.crmplus.app

import android.app.Application
import com.crmplus.app.data.local.SessionManager
import com.crmplus.app.data.remote.NetworkClient
import com.crmplus.app.data.repository.CrmRepository

class CrmApplication : Application() {
    lateinit var sessionManager: SessionManager
        private set

    lateinit var repository: CrmRepository
        private set

    override fun onCreate() {
        super.onCreate()
        sessionManager = SessionManager(this)
        val networkClient = NetworkClient(sessionManager)
        repository = CrmRepository(networkClient, sessionManager)
    }
}
