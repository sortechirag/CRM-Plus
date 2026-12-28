package com.crmplus.app.data.repository

import com.crmplus.app.data.local.SessionManager
import com.crmplus.app.data.model.ActivityItem
import com.crmplus.app.data.model.CreateNoteRequest
import com.crmplus.app.data.model.Lead
import com.crmplus.app.data.model.LeadStage
import com.crmplus.app.data.model.LoginRequest
import com.crmplus.app.data.model.LoginResponseData
import com.crmplus.app.data.model.Note
import com.crmplus.app.data.model.Pagination
import com.crmplus.app.data.model.UpdateStageRequest
import com.crmplus.app.data.remote.NetworkClient
import org.json.JSONObject
import retrofit2.Response

class UnauthorizedException(message: String = "Session expired. Please sign in again.") :
    Exception(message)

data class PaginatedLeads(
    val leads: List<Lead>,
    val pagination: Pagination
)

class CrmRepository(
    private val networkClient: NetworkClient,
    private val sessionManager: SessionManager
) {
    private val api get() = networkClient.getApiService()

    suspend fun login(email: String, password: String): Result<LoginResponseData> = safeCall {
        val response = api.login(LoginRequest(email.trim(), password))
        val body = unwrap(response)
        sessionManager.saveAuth(
            token = body.accessToken,
            name = body.employee.name,
            email = body.employee.email
        )
        body
    }

    suspend fun logout() {
        runCatching { api.logout() }
        sessionManager.clearAuth()
    }

    suspend fun getLeads(page: Int, limit: Int = 50): Result<PaginatedLeads> = safeCall {
        val response = api.getLeads(page = page, limit = limit)
        val raw = response.body()
        if (response.isSuccessful && raw != null && raw.success) {
            PaginatedLeads(
                leads = raw.data.orEmpty(),
                pagination = raw.pagination ?: Pagination(page = page, limit = limit)
            )
        } else {
            throw parseError(response)
        }
    }

    suspend fun searchLeads(query: String, page: Int, limit: Int = 50): Result<PaginatedLeads> =
        safeCall {
            val response = api.searchLeads(query = query, page = page, limit = limit)
            val raw = response.body()
            if (response.isSuccessful && raw != null && raw.success) {
                PaginatedLeads(
                    leads = raw.data.orEmpty(),
                    pagination = raw.pagination ?: Pagination(page = page, limit = limit)
                )
            } else {
                throw parseError(response)
            }
        }

    suspend fun getLeadById(id: String): Result<Lead> = safeCall {
        unwrap(api.getLeadById(id))
    }

    suspend fun getLeadNotes(leadId: String): Result<List<Note>> = safeCall {
        unwrap(api.getLeadNotes(leadId))
    }

    suspend fun addNote(leadId: String, content: String): Result<Note> = safeCall {
        unwrap(api.createNote(leadId, CreateNoteRequest(content.trim())))
    }

    suspend fun getLeadActivities(leadId: String): Result<List<ActivityItem>> = safeCall {
        unwrap(api.getLeadActivities(leadId))
    }

    suspend fun getStages(): Result<List<LeadStage>> = safeCall {
        unwrap(api.getStages())
    }

    suspend fun updateLeadStage(leadId: String, stageId: String): Result<Lead> = safeCall {
        unwrap(api.updateLeadStage(leadId, UpdateStageRequest(stageId)))
    }

    private fun <T> unwrap(response: Response<com.crmplus.app.data.model.ApiResponse<T>>): T {
        val body = response.body()
        if (response.isSuccessful && body != null && body.success && body.data != null) {
            return body.data
        }
        throw parseError(response)
    }

    private fun <T> parseError(response: Response<T>): Exception {
        if (response.code() == 401) {
            sessionManager.clearAuth()
            return UnauthorizedException()
        }
        val errorBody = response.errorBody()?.string()
        val message = try {
            if (!errorBody.isNullOrBlank()) {
                val json = JSONObject(errorBody)
                json.optString("message").ifBlank {
                    json.optString("error").ifBlank { "Request failed (${response.code()})" }
                }
            } else {
                "Request failed (${response.code()})"
            }
        } catch (_: Exception) {
            "Request failed (${response.code()})"
        }
        return Exception(message)
    }

    private suspend inline fun <T> safeCall(crossinline block: suspend () -> T): Result<T> {
        return try {
            Result.success(block())
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
