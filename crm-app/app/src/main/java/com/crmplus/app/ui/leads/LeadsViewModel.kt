package com.crmplus.app.ui.leads

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.crmplus.app.data.model.Lead
import com.crmplus.app.data.repository.CrmRepository
import com.crmplus.app.data.repository.UnauthorizedException
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class LeadsUiState(
    val leads: List<Lead> = emptyList(),
    val searchQuery: String = "",
    val isLoading: Boolean = false,
    val isLoadingMore: Boolean = false,
    val isRefreshing: Boolean = false,
    val currentPage: Int = 1,
    val totalPages: Int = 1,
    val totalLeads: Int = 0,
    val errorMessage: String? = null,
    val isUnauthorized: Boolean = false,
    val isAddingNote: Boolean = false,
    val toastMessage: String? = null
) {
    val hasMore: Boolean get() = currentPage < totalPages
}

class LeadsViewModel(private val repository: CrmRepository) : ViewModel() {

    private val _uiState = MutableStateFlow(LeadsUiState())
    val uiState: StateFlow<LeadsUiState> = _uiState.asStateFlow()

    private var fetchJob: Job? = null
    private var searchDebounceJob: Job? = null

    init {
        loadInitial()
    }

    fun loadInitial() {
        fetchPage(page = 1, isRefresh = false, append = false)
    }

    fun refresh() {
        fetchPage(page = 1, isRefresh = true, append = false)
    }

    fun loadNextPage() {
        val state = _uiState.value
        if (state.isLoading || state.isLoadingMore || !state.hasMore) return
        fetchPage(page = state.currentPage + 1, isRefresh = false, append = true)
    }

    fun onSearchQueryChange(newQuery: String) {
        _uiState.update { it.copy(searchQuery = newQuery) }
        searchDebounceJob?.cancel()
        searchDebounceJob = viewModelScope.launch {
            delay(350)
            fetchPage(page = 1, isRefresh = false, append = false)
        }
    }

    fun clearSearch() {
        if (_uiState.value.searchQuery.isEmpty()) return
        searchDebounceJob?.cancel()
        _uiState.update { it.copy(searchQuery = "") }
        fetchPage(page = 1, isRefresh = false, append = false)
    }

    fun submitSearchNow() {
        searchDebounceJob?.cancel()
        fetchPage(page = 1, isRefresh = false, append = false)
    }

    private fun fetchPage(page: Int, isRefresh: Boolean, append: Boolean) {
        fetchJob?.cancel()
        val query = _uiState.value.searchQuery.trim()

        fetchJob = viewModelScope.launch {
            _uiState.update {
                it.copy(
                    isLoading = !append && !isRefresh,
                    isRefreshing = isRefresh,
                    isLoadingMore = append,
                    errorMessage = null
                )
            }

            val result = if (query.isNotEmpty()) {
                // Separate search API endpoint to search across all backend data
                repository.searchLeads(query = query, page = page, limit = PAGE_SIZE)
            } else {
                repository.getLeads(page = page, limit = PAGE_SIZE)
            }

            result.onSuccess { data ->
                _uiState.update { current ->
                    val mergedLeads = if (append) {
                        val existingIds = current.leads.map { it.id }.toHashSet()
                        current.leads + data.leads.filter { it.id !in existingIds }
                    } else {
                        data.leads
                    }
                    current.copy(
                        leads = mergedLeads,
                        currentPage = data.pagination.page,
                        totalPages = data.pagination.totalPages,
                        totalLeads = data.pagination.total,
                        isLoading = false,
                        isRefreshing = false,
                        isLoadingMore = false,
                        errorMessage = null
                    )
                }
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        isRefreshing = false,
                        isLoadingMore = false,
                        isUnauthorized = err is UnauthorizedException,
                        errorMessage = err.message ?: "Failed to load leads"
                    )
                }
            }
        }
    }

    fun addNote(leadId: String, content: String, onSuccess: () -> Unit = {}) {
        if (content.isBlank()) return
        viewModelScope.launch {
            _uiState.update { it.copy(isAddingNote = true) }
            val result = repository.addNote(leadId, content)
            result.onSuccess {
                _uiState.update {
                    it.copy(isAddingNote = false, toastMessage = "Note added")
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

    fun consumeToast() {
        _uiState.update { it.copy(toastMessage = null) }
    }

    fun logout(onLoggedOut: () -> Unit) {
        viewModelScope.launch {
            repository.logout()
            onLoggedOut()
        }
    }

    class Factory(private val repository: CrmRepository) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return LeadsViewModel(repository) as T
        }
    }

    companion object {
        const val PAGE_SIZE = 50
    }
}
