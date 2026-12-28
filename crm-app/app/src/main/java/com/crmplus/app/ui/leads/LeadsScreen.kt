package com.crmplus.app.ui.leads

import android.Manifest
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Call
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Event
import androidx.compose.material.icons.outlined.NoteAdd
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.crmplus.app.data.model.Lead
import com.crmplus.app.ui.components.AddNoteBottomSheet
import com.crmplus.app.ui.theme.CrmColors
import com.crmplus.app.util.LeadActions

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LeadsScreen(
    viewModel: LeadsViewModel,
    onLeadClick: (Lead) -> Unit,
    onLoggedOut: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    val context = LocalContext.current
    val keyboardController = LocalSoftwareKeyboardController.current
    val listState = rememberLazyListState()

    var noteTargetLead by remember { mutableStateOf<Lead?>(null) }
    var pendingCallNumber by remember { mutableStateOf<String?>(null) }

    val callPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { _ ->
        pendingCallNumber?.let { number ->
            LeadActions.placeDirectCall(context, number)
        }
        pendingCallNumber = null
    }

    fun handleDirectCall(mobile: String) {
        if (LeadActions.hasCallPermission(context)) {
            LeadActions.placeDirectCall(context, mobile)
        } else {
            pendingCallNumber = mobile
            callPermissionLauncher.launch(Manifest.permission.CALL_PHONE)
        }
    }

    LaunchedEffect(state.isUnauthorized) {
        if (state.isUnauthorized) {
            onLoggedOut()
        }
    }

    LaunchedEffect(state.toastMessage) {
        state.toastMessage?.let { msg ->
            Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()
            viewModel.consumeToast()
        }
    }

    // Automatically load the next 50 leads when scrolling near the bottom
    val shouldLoadMore by remember {
        derivedStateOf {
            val totalItems = listState.layoutInfo.totalItemsCount
            val lastVisible = listState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
            totalItems > 0 && lastVisible >= totalItems - 6
        }
    }

    LaunchedEffect(shouldLoadMore, state.leads.size) {
        if (shouldLoadMore && state.hasMore && !state.isLoading && !state.isLoadingMore) {
            viewModel.loadNextPage()
        }
    }

    Scaffold(
        containerColor = CrmColors.Background,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = CrmColors.Surface
                ),
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = "Leads",
                            style = MaterialTheme.typography.titleLarge
                        )
                        if (state.totalLeads > 0) {
                            Surface(
                                color = CrmColors.SurfaceVariant,
                                shape = RoundedCornerShape(999.dp)
                            ) {
                                Text(
                                    text = "${state.totalLeads}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = CrmColors.TextSecondary,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                        }
                    }
                },
                actions = {
                    IconButton(onClick = { viewModel.logout(onLoggedOut) }) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Outlined.Logout,
                            contentDescription = "Sign out",
                            tint = CrmColors.TextSecondary
                        )
                    }
                }
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            // Search Bar backed by /api/v1/leads/search
            Surface(
                color = CrmColors.Surface,
                shadowElevation = 1.dp
            ) {
                OutlinedTextField(
                    value = state.searchQuery,
                    onValueChange = { viewModel.onSearchQueryChange(it) },
                    placeholder = {
                        Text(
                            text = "Search all leads by name, number, email...",
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    },
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Outlined.Search,
                            contentDescription = "Search",
                            tint = CrmColors.TextSecondary
                        )
                    },
                    trailingIcon = {
                        if (state.searchQuery.isNotEmpty()) {
                            IconButton(onClick = { viewModel.clearSearch() }) {
                                Icon(
                                    imageVector = Icons.Outlined.Close,
                                    contentDescription = "Clear search",
                                    tint = CrmColors.TextSecondary
                                )
                            }
                        }
                    },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedContainerColor = CrmColors.Background,
                        unfocusedContainerColor = CrmColors.Background,
                        focusedBorderColor = CrmColors.Primary,
                        unfocusedBorderColor = CrmColors.Border
                    ),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                    keyboardActions = KeyboardActions(
                        onSearch = {
                            keyboardController?.hide()
                            viewModel.submitSearchNow()
                        }
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 10.dp)
                )
            }

            PullToRefreshBox(
                isRefreshing = state.isRefreshing,
                onRefresh = { viewModel.refresh() },
                modifier = Modifier.fillMaxSize()
            ) {
                when {
                    state.isLoading && state.leads.isEmpty() -> {
                        Box(
                            modifier = Modifier.fillMaxSize(),
                            contentAlignment = Alignment.Center
                        ) {
                            CircularProgressIndicator(color = CrmColors.Primary)
                        }
                    }

                    state.errorMessage != null && state.leads.isEmpty() -> {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(24.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Text(
                                    text = state.errorMessage ?: "Something went wrong",
                                    color = CrmColors.TextSecondary,
                                    style = MaterialTheme.typography.bodyLarge
                                )
                                Button(onClick = { viewModel.loadInitial() }) {
                                    Text("Retry")
                                }
                            }
                        }
                    }

                    state.leads.isEmpty() -> {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(24.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = if (state.searchQuery.isNotBlank()) {
                                    "No leads matched \"${state.searchQuery}\""
                                } else {
                                    "No leads found"
                                },
                                color = CrmColors.TextSecondary,
                                style = MaterialTheme.typography.bodyLarge
                            )
                        }
                    }

                    else -> {
                        LazyColumn(
                            state = listState,
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.fillMaxSize()
                        ) {
                            items(
                                items = state.leads,
                                key = { it.id }
                            ) { lead ->
                                LeadListItem(
                                    lead = lead,
                                    onClick = { onLeadClick(lead) },
                                    onCallClick = { handleDirectCall(lead.mobile) },
                                    onWhatsAppClick = {
                                        LeadActions.openWhatsAppChat(context, lead.mobile)
                                    },
                                    onAddNoteClick = { noteTargetLead = lead },
                                    onAddFollowUpClick = {
                                        LeadActions.openGoogleCalendarFollowUp(context, lead)
                                    }
                                )
                            }

                            if (state.isLoadingMore) {
                                item(key = "loading_more") {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(16.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        CircularProgressIndicator(
                                            color = CrmColors.Primary,
                                            strokeWidth = 2.5.dp,
                                            modifier = Modifier.size(26.dp)
                                        )
                                    }
                                }
                            } else if (!state.hasMore && state.leads.isNotEmpty()) {
                                item(key = "end_of_list") {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(vertical = 12.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = "Showing all ${state.leads.size} leads",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = CrmColors.TextMuted
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    noteTargetLead?.let { lead ->
        AddNoteBottomSheet(
            leadName = lead.name,
            isSubmitting = state.isAddingNote,
            onDismiss = { noteTargetLead = null },
            onSave = { content ->
                viewModel.addNote(lead.id, content) {
                    noteTargetLead = null
                }
            }
        )
    }
}

@Composable
private fun LeadListItem(
    lead: Lead,
    onClick: () -> Unit,
    onCallClick: () -> Unit,
    onWhatsAppClick: () -> Unit,
    onAddNoteClick: () -> Unit,
    onAddFollowUpClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = CrmColors.Surface),
        border = BorderStroke(1.dp, CrmColors.Border),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            // Left: Name & Number
            Column(
                modifier = Modifier
                    .weight(1f)
                    .padding(end = 8.dp),
                verticalArrangement = Arrangement.spacedBy(3.dp)
            ) {
                Text(
                    text = lead.name,
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = lead.mobile,
                    style = MaterialTheme.typography.bodyMedium,
                    color = CrmColors.TextSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                if (lead.stageId != null) {
                    Spacer(modifier = Modifier.height(2.dp))
                    StagePill(name = lead.stageId.name, hexColor = lead.stageId.color)
                }
            }

            // Right: Call, WA, Add Note, Add Follow-up
            Row(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                ActionIconPill(
                    icon = Icons.Outlined.Call,
                    contentDescription = "Call ${lead.name}",
                    tint = CrmColors.CallGreen,
                    background = CrmColors.CallBg,
                    onClick = onCallClick
                )
                ActionIconPill(
                    icon = Icons.AutoMirrored.Outlined.Chat,
                    contentDescription = "WhatsApp ${lead.name}",
                    tint = CrmColors.WhatsAppGreen,
                    background = CrmColors.WhatsAppBg,
                    onClick = onWhatsAppClick
                )
                ActionIconPill(
                    icon = Icons.Outlined.NoteAdd,
                    contentDescription = "Add note for ${lead.name}",
                    tint = CrmColors.NoteIndigo,
                    background = CrmColors.NoteBg,
                    onClick = onAddNoteClick
                )
                ActionIconPill(
                    icon = Icons.Outlined.Event,
                    contentDescription = "Add follow-up for ${lead.name}",
                    tint = CrmColors.FollowUpAmber,
                    background = CrmColors.FollowUpBg,
                    onClick = onAddFollowUpClick
                )
            }
        }
    }
}

@Composable
private fun ActionIconPill(
    icon: ImageVector,
    contentDescription: String,
    tint: Color,
    background: Color,
    onClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .size(38.dp)
            .clip(CircleShape)
            .background(background)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        Icon(
            imageVector = icon,
            contentDescription = contentDescription,
            tint = tint,
            modifier = Modifier.size(19.dp)
        )
    }
}

@Composable
fun StagePill(name: String, hexColor: String?) {
    val parsedColor = remember(hexColor) {
        try {
            if (!hexColor.isNullOrBlank()) {
                Color(android.graphics.Color.parseColor(hexColor))
            } else {
                CrmColors.Primary
            }
        } catch (_: Exception) {
            CrmColors.Primary
        }
    }
    Surface(
        color = parsedColor.copy(alpha = 0.12f),
        shape = RoundedCornerShape(6.dp)
    ) {
        Text(
            text = name,
            color = parsedColor,
            fontSize = 11.sp,
            fontWeight = FontWeight.Medium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
        )
    }
}
