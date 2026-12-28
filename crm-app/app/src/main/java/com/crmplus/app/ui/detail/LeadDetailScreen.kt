package com.crmplus.app.ui.detail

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
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.outlined.Business
import androidx.compose.material.icons.outlined.Call
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Event
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.NoteAdd
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Phone
import androidx.compose.material.icons.outlined.Source
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.crmplus.app.data.model.ActivityItem
import com.crmplus.app.data.model.Lead
import com.crmplus.app.data.model.Note
import com.crmplus.app.ui.components.AddNoteBottomSheet
import com.crmplus.app.ui.leads.StagePill
import com.crmplus.app.ui.theme.CrmColors
import com.crmplus.app.util.LeadActions
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun LeadDetailScreen(
    viewModel: LeadDetailViewModel,
    onBack: () -> Unit,
    onUnauthorized: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    val context = LocalContext.current

    var showAddNoteSheet by remember { mutableStateOf(false) }
    var showStagePicker by remember { mutableStateOf(false) }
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
            onUnauthorized()
        }
    }

    LaunchedEffect(state.toastMessage) {
        state.toastMessage?.let { msg ->
            Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()
            viewModel.consumeToast()
        }
    }

    Scaffold(
        containerColor = CrmColors.Background,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CrmColors.Surface),
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                            contentDescription = "Back"
                        )
                    }
                },
                title = {
                    Text(
                        text = state.lead?.name ?: "Lead Details",
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            )
        }
    ) { innerPadding ->
        when {
            state.isLoading -> {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding),
                    contentAlignment = Alignment.Center
                ) {
                    CircularProgressIndicator(color = CrmColors.Primary)
                }
            }

            state.errorMessage != null && state.lead == null -> {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(
                            text = state.errorMessage ?: "Unable to load lead",
                            color = CrmColors.TextSecondary
                        )
                        Button(onClick = { viewModel.loadAll() }) {
                            Text("Retry")
                        }
                    }
                }
            }

            state.lead != null -> {
                val lead = state.lead!!
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    // Header & Quick Actions Card
                    item(key = "header") {
                        LeadHeaderCard(
                            lead = lead,
                            onCallClick = { handleDirectCall(lead.mobile) },
                            onWhatsAppClick = { LeadActions.openWhatsAppChat(context, lead.mobile) },
                            onAddNoteClick = { showAddNoteSheet = true },
                            onAddFollowUpClick = {
                                LeadActions.openGoogleCalendarFollowUp(context, lead)
                            },
                            onStageClick = {
                                if (state.stages.isNotEmpty()) {
                                    showStagePicker = true
                                }
                            }
                        )
                    }

                    // Lead Information Card
                    item(key = "info") {
                        LeadInfoCard(lead = lead)
                    }

                    // Notes Section
                    item(key = "notes_header") {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Notes (${state.notes.size})",
                                style = MaterialTheme.typography.titleMedium
                            )
                            TextButton(onClick = { showAddNoteSheet = true }) {
                                Icon(
                                    imageVector = Icons.Outlined.NoteAdd,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.size(4.dp))
                                Text("Add Note")
                            }
                        }
                    }

                    if (state.notes.isEmpty()) {
                        item(key = "no_notes") {
                            Surface(
                                color = CrmColors.Surface,
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, CrmColors.Border),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(
                                    text = "No notes added yet.",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = CrmColors.TextMuted,
                                    modifier = Modifier.padding(16.dp)
                                )
                            }
                        }
                    } else {
                        items(items = state.notes, key = { "note_${it.id}" }) { note ->
                            NoteCard(note = note)
                        }
                    }

                    // Activity Timeline Section
                    item(key = "activities_header") {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(top = 4.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.History,
                                contentDescription = null,
                                tint = CrmColors.TextSecondary,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = "Activity Timeline",
                                style = MaterialTheme.typography.titleMedium
                            )
                        }
                    }

                    if (state.activities.isEmpty()) {
                        item(key = "no_activities") {
                            Surface(
                                color = CrmColors.Surface,
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, CrmColors.Border),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(
                                    text = "No recorded activity yet.",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = CrmColors.TextMuted,
                                    modifier = Modifier.padding(16.dp)
                                )
                            }
                        }
                    } else {
                        items(items = state.activities, key = { "act_${it.id}" }) { activity ->
                            ActivityRow(activity = activity)
                        }
                    }
                }
            }
        }
    }

    if (showAddNoteSheet && state.lead != null) {
        AddNoteBottomSheet(
            leadName = state.lead!!.name,
            isSubmitting = state.isAddingNote,
            onDismiss = { showAddNoteSheet = false },
            onSave = { content ->
                viewModel.addNote(content) {
                    showAddNoteSheet = false
                }
            }
        )
    }

    if (showStagePicker && state.stages.isNotEmpty()) {
        AlertDialog(
            onDismissRequest = { showStagePicker = false },
            title = { Text("Change Pipeline Stage") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    state.stages.forEach { stage ->
                        val isSelected = stage.id == state.lead?.stageId?.id
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = if (isSelected) CrmColors.Primary.copy(alpha = 0.1f) else CrmColors.SurfaceVariant,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    showStagePicker = false
                                    if (!isSelected) {
                                        viewModel.updateStage(stage.id)
                                    }
                                }
                        ) {
                            Text(
                                text = stage.name,
                                fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Normal,
                                color = if (isSelected) CrmColors.Primary else CrmColors.TextPrimary,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp)
                            )
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showStagePicker = false }) {
                    Text("Close")
                }
            }
        )
    }
}

@Composable
private fun LeadHeaderCard(
    lead: Lead,
    onCallClick: () -> Unit,
    onWhatsAppClick: () -> Unit,
    onAddNoteClick: () -> Unit,
    onAddFollowUpClick: () -> Unit,
    onStageClick: () -> Unit
) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = CrmColors.Surface),
        border = BorderStroke(1.dp, CrmColors.Border),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        text = lead.name,
                        style = MaterialTheme.typography.titleLarge
                    )
                    Text(
                        text = lead.mobile,
                        style = MaterialTheme.typography.bodyLarge,
                        color = CrmColors.TextSecondary
                    )
                }
                if (lead.stageId != null) {
                    Box(modifier = Modifier.clickable(onClick = onStageClick)) {
                        StagePill(name = lead.stageId.name, hexColor = lead.stageId.color)
                    }
                }
            }

            HorizontalDivider(color = CrmColors.Border)

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                QuickActionButton(
                    label = "Call",
                    icon = Icons.Outlined.Call,
                    tint = CrmColors.CallGreen,
                    background = CrmColors.CallBg,
                    onClick = onCallClick
                )
                QuickActionButton(
                    label = "WhatsApp",
                    icon = Icons.AutoMirrored.Outlined.Chat,
                    tint = CrmColors.WhatsAppGreen,
                    background = CrmColors.WhatsAppBg,
                    onClick = onWhatsAppClick
                )
                QuickActionButton(
                    label = "Add Note",
                    icon = Icons.Outlined.NoteAdd,
                    tint = CrmColors.NoteIndigo,
                    background = CrmColors.NoteBg,
                    onClick = onAddNoteClick
                )
                QuickActionButton(
                    label = "Follow-up",
                    icon = Icons.Outlined.Event,
                    tint = CrmColors.FollowUpAmber,
                    background = CrmColors.FollowUpBg,
                    onClick = onAddFollowUpClick
                )
            }
        }
    }
}

@Composable
private fun QuickActionButton(
    label: String,
    icon: ImageVector,
    tint: Color,
    background: Color,
    onClick: () -> Unit
) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
        modifier = Modifier
            .clip(RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 8.dp, vertical = 4.dp)
    ) {
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(background),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = label,
                tint = tint,
                modifier = Modifier.size(21.dp)
            )
        }
        Text(
            text = label,
            fontSize = 12.sp,
            fontWeight = FontWeight.Medium,
            color = CrmColors.TextPrimary
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun LeadInfoCard(lead: Lead) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = CrmColors.Surface),
        border = BorderStroke(1.dp, CrmColors.Border),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                text = "Lead Information",
                style = MaterialTheme.typography.titleMedium
            )
            InfoRow(Icons.Outlined.Phone, "Mobile", lead.mobile)
            if (!lead.email.isNullOrBlank()) {
                InfoRow(Icons.Outlined.Email, "Email", lead.email)
            }
            if (!lead.company.isNullOrBlank()) {
                InfoRow(Icons.Outlined.Business, "Company", lead.company)
            }
            if (!lead.source.isNullOrBlank()) {
                InfoRow(Icons.Outlined.Source, "Source", lead.source)
            }
            if (lead.assignedTo != null) {
                InfoRow(Icons.Outlined.Person, "Assigned To", lead.assignedTo.name)
            }
            if (lead.tags.isNotEmpty()) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    lead.tags.forEach { tag ->
                        StagePill(name = tag.name, hexColor = tag.color)
                    }
                }
            }
        }
    }
}

@Composable
private fun InfoRow(icon: ImageVector, label: String, value: String) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = CrmColors.TextMuted,
            modifier = Modifier.size(18.dp)
        )
        Column {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = CrmColors.TextMuted
            )
            Text(
                text = value,
                style = MaterialTheme.typography.bodyLarge
            )
        }
    }
}

@Composable
private fun NoteCard(note: Note) {
    Card(
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = CrmColors.Surface),
        border = BorderStroke(1.dp, CrmColors.Border),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = note.content,
                style = MaterialTheme.typography.bodyLarge
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = note.employeeId?.name ?: "Team member",
                    style = MaterialTheme.typography.labelMedium,
                    color = CrmColors.TextSecondary
                )
                Text(
                    text = formatIsoDate(note.createdAt),
                    style = MaterialTheme.typography.labelMedium,
                    color = CrmColors.TextMuted
                )
            }
        }
    }
}

@Composable
private fun ActivityRow(activity: ActivityItem) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = CrmColors.Surface,
        border = BorderStroke(1.dp, CrmColors.Border)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = formatActionLabel(activity.action),
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Medium,
                    color = CrmColors.TextPrimary
                )
                Text(
                    text = "by ${activity.actorId?.name ?: "System"}",
                    style = MaterialTheme.typography.labelMedium,
                    color = CrmColors.TextSecondary
                )
            }
            Text(
                text = formatIsoDate(activity.createdAt),
                style = MaterialTheme.typography.labelMedium,
                color = CrmColors.TextMuted
            )
        }
    }
}

private fun formatActionLabel(action: String): String {
    return action.lowercase()
        .replace('_', ' ')
        .replaceFirstChar { it.uppercase() }
}

private fun formatIsoDate(iso: String?): String {
    if (iso.isNullOrBlank()) return ""
    return try {
        val instant = Instant.parse(iso)
        val formatter = DateTimeFormatter.ofPattern("dd MMM, hh:mm a")
            .withZone(ZoneId.systemDefault())
        formatter.format(instant)
    } catch (_: Exception) {
        iso.take(10)
    }
}
