package com.crmplus.app.ui.detail

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.crmplus.app.data.model.ActivityItem
import com.crmplus.app.data.model.Lead
import com.crmplus.app.data.model.LeadStage
import com.crmplus.app.data.model.Note
import com.crmplus.app.data.repository.CrmRepository
import com.crmplus.app.data.repository.UnauthorizedException
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class LeadDetailUiState(
    val lead: Lead? = null,
    val notes: List<Note> = emptyList(),
    val activities: List<ActivityItem> = emptyList(),
    val stages: List<LeadStage> = emptyList(),
    val isLoading: Boolean = true,
    val isAddingNote: Boolean = false,
    val isUpdatingStage: Boolean = false,
    val errorMessage: String? = null,
    val toastMessage: String? = null,
    val isUnauthorized: Boolean = false
)

class LeadDetailViewModel(
    private val leadId: String,
    private val repository: CrmRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(LeadDetailUiState())
    val uiState: StateFlow<LeadDetailUiState> = _uiState.asStateFlow()

    init {
        loadAll()
    }

    fun loadAll() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }

            val leadDeferred = async { repository.getLeadById(leadId) }
            val notesDeferred = async { repository.getLeadNotes(leadId) }
            val activitiesDeferred = async { repository.getLeadActivities(leadId) }
            val stagesDeferred = async { repository.getStages() }

            val leadResult = leadDeferred.await()
            val notesResult = notesDeferred.await()
            val activitiesResult = activitiesDeferred.await()
            val stagesResult = stagesDeferred.await()

            leadResult.onSuccess { lead ->
                _uiState.update {
                    it.copy(
                        lead = lead,
                        notes = notesResult.getOrDefault(emptyList()),
                        activities = activitiesResult.getOrDefault(emptyList()),
                        stages = stagesResult.getOrDefault(emptyList()),
                        isLoading = false,
                        errorMessage = null
                    )
                }
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        isUnauthorized = err is UnauthorizedException,
                        errorMessage = err.message ?: "Failed to load lead details"
                    )
                }
            }
        }
    }

    fun addNote(content: String, onSuccess: () -> Unit = {}) {
        if (content.isBlank()) return
        viewModelScope.launch {
            _uiState.update { it.copy(isAddingNote = true) }
            val result = repository.addNote(leadId, content)
            result.onSuccess { note ->
                val activities = repository.getLeadActivities(leadId).getOrNull()
                _uiState.update { current ->
                    current.copy(
                        isAddingNote = false,
                        notes = listOf(note) + current.notes,
                        activities = activities ?: current.activities,
                        toastMessage = "Note added"
                    )
                }
                onSuccess()
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        isAddingNote = false,
                        isUnauthorized = err is UnauthorizedException,
                        toastMessage = err.message ?: "Failed to add note"
                    )
                }
            }
        }
    }

    fun updateStage(stageId: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isUpdatingStage = true) }
            val result = repository.updateLeadStage(leadId, stageId)
            result.onSuccess { updatedLead ->
                val activities = repository.getLeadActivities(leadId).getOrNull()
                _uiState.update { current ->
                    current.copy(
                        isUpdatingStage = false,
                        lead = updatedLead,
                        activities = activities ?: current.activities,
                        toastMessage = "Stage updated"
                    )
                }
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        isUpdatingStage = false,
                        isUnauthorized = err is UnauthorizedException,
                        toastMessage = err.message ?: "Failed to update stage"
                    )
                }
            }
        }
    }

    fun consumeToast() {
        _uiState.update { it.copy(toastMessage = null) }
    }

    class Factory(
        private val leadId: String,
        private val repository: CrmRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return LeadDetailViewModel(leadId, repository) as T
        }
    }
}
