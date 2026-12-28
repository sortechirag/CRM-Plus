package com.crmplus.app.data.model

import com.google.gson.annotations.SerializedName

data class ApiResponse<T>(
    val success: Boolean = false,
    val data: T? = null,
    val message: String? = null,
    val pagination: Pagination? = null
)

data class Pagination(
    val page: Int = 1,
    val limit: Int = 50,
    val total: Int = 0,
    val totalPages: Int = 1
)

data class Employee(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val role: String? = null,
    val leadAccess: String? = null
)

data class LeadStage(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val color: String? = null,
    val position: Int? = null
)

data class Tag(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val color: String? = null
)

data class Lead(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val mobile: String = "",
    val normalizedMobile: String? = null,
    val email: String? = null,
    val company: String? = null,
    val source: String? = null,
    val stageId: LeadStage? = null,
    val tags: List<Tag> = emptyList(),
    val assignedTo: Employee? = null,
    val createdBy: Employee? = null,
    val createdAt: String? = null,
    val updatedAt: String? = null
)

data class Note(
    @SerializedName("_id") val id: String = "",
    val leadId: String = "",
    val employeeId: Employee? = null,
    val content: String = "",
    val createdAt: String? = null,
    val updatedAt: String? = null
)

data class ActivityItem(
    @SerializedName("_id") val id: String = "",
    val leadId: String = "",
    val actorId: Employee? = null,
    val action: String = "",
    val oldValue: Map<String, Any?>? = null,
    val newValue: Map<String, Any?>? = null,
    val createdAt: String? = null
)

data class LoginRequest(
    val email: String,
    val password: String
)

data class LoginResponseData(
    val accessToken: String,
    val employee: Employee
)

data class CreateNoteRequest(
    val content: String
)

data class UpdateStageRequest(
    val stageId: String
)
