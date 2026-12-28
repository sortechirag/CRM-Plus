package com.crmplus.app.data.remote

import com.crmplus.app.data.model.ActivityItem
import com.crmplus.app.data.model.ApiResponse
import com.crmplus.app.data.model.CreateNoteRequest
import com.crmplus.app.data.model.Employee
import com.crmplus.app.data.model.Lead
import com.crmplus.app.data.model.LeadStage
import com.crmplus.app.data.model.LoginRequest
import com.crmplus.app.data.model.LoginResponseData
import com.crmplus.app.data.model.Note
import com.crmplus.app.data.model.UpdateStageRequest
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

interface CrmApiService {

    @POST("auth/login")
    suspend fun login(@Body request: LoginRequest): Response<ApiResponse<LoginResponseData>>

    @POST("auth/logout")
    suspend fun logout(): Response<ApiResponse<Unit>>

    @GET("auth/me")
    suspend fun getMe(): Response<ApiResponse<Employee>>

    @GET("leads")
    suspend fun getLeads(
        @Query("page") page: Int,
        @Query("limit") limit: Int = 50,
        @Query("sortBy") sortBy: String = "createdAt",
        @Query("sortOrder") sortOrder: String = "desc"
    ): Response<ApiResponse<List<Lead>>>

    @GET("leads/search")
    suspend fun searchLeads(
        @Query("q") query: String,
        @Query("page") page: Int,
        @Query("limit") limit: Int = 50
    ): Response<ApiResponse<List<Lead>>>

    @GET("leads/{id}")
    suspend fun getLeadById(@Path("id") id: String): Response<ApiResponse<Lead>>

    @PATCH("leads/{id}/stage")
    suspend fun updateLeadStage(
        @Path("id") id: String,
        @Body body: UpdateStageRequest
    ): Response<ApiResponse<Lead>>

    @GET("leads/{leadId}/notes")
    suspend fun getLeadNotes(@Path("leadId") leadId: String): Response<ApiResponse<List<Note>>>

    @POST("leads/{leadId}/notes")
    suspend fun createNote(
        @Path("leadId") leadId: String,
        @Body request: CreateNoteRequest
    ): Response<ApiResponse<Note>>

    @GET("leads/{leadId}/activities")
    suspend fun getLeadActivities(
        @Path("leadId") leadId: String,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 50
    ): Response<ApiResponse<List<ActivityItem>>>

    @GET("stages")
    suspend fun getStages(): Response<ApiResponse<List<LeadStage>>>
}
