package com.crmplus.app.util

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.CalendarContract
import android.widget.Toast
import androidx.core.content.ContextCompat
import com.crmplus.app.data.model.Lead
import java.util.Calendar

object LeadActions {

    fun hasCallPermission(context: Context): Boolean {
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.CALL_PHONE
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun placeDirectCall(context: Context, phoneNumber: String) {
        val cleanPhone = phoneNumber.trim()
        if (cleanPhone.isEmpty()) {
            Toast.makeText(context, "No phone number available", Toast.LENGTH_SHORT).show()
            return
        }
        val uri = Uri.parse("tel:${Uri.encode(cleanPhone)}")
        val intent = if (hasCallPermission(context)) {
            Intent(Intent.ACTION_CALL, uri)
        } else {
            Intent(Intent.ACTION_DIAL, uri)
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            context.startActivity(intent)
        } catch (_: Exception) {
            Toast.makeText(context, "No phone app found", Toast.LENGTH_SHORT).show()
        }
    }

    fun openWhatsAppChat(context: Context, phoneNumber: String) {
        val formatted = formatWhatsAppNumber(phoneNumber)
        if (formatted.isEmpty()) {
            Toast.makeText(context, "Invalid phone number for WhatsApp", Toast.LENGTH_SHORT).show()
            return
        }

        val waUri = Uri.parse("https://wa.me/$formatted")
        val waIntent = Intent(Intent.ACTION_VIEW, waUri).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        // Prefer WhatsApp app directly if installed, otherwise open via wa.me link
        val pm = context.packageManager
        val whatsappPackages = listOf("com.whatsapp", "com.whatsapp.w4b")
        val installedPkg = whatsappPackages.firstOrNull { pkg ->
            try {
                pm.getPackageInfo(pkg, 0)
                true
            } catch (_: Exception) {
                false
            }
        }

        if (installedPkg != null) {
            waIntent.setPackage(installedPkg)
        }

        try {
            context.startActivity(waIntent)
        } catch (_: Exception) {
            try {
                val fallback = Intent(Intent.ACTION_VIEW, waUri).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(fallback)
            } catch (_: Exception) {
                Toast.makeText(context, "Could not open WhatsApp", Toast.LENGTH_SHORT).show()
            }
        }
    }

    fun openGoogleCalendarFollowUp(context: Context, lead: Lead) {
        val cal = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, 1)
            set(Calendar.HOUR_OF_DAY, 10)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val startMillis = cal.timeInMillis
        val endMillis = startMillis + 30 * 60 * 1000L

        val description = buildString {
            append("Follow-up task for ${lead.name}\n")
            append("Phone: ${lead.mobile}\n")
            if (!lead.email.isNullOrBlank()) append("Email: ${lead.email}\n")
            if (!lead.company.isNullOrBlank()) append("Company: ${lead.company}\n")
            if (lead.stageId != null) append("Stage: ${lead.stageId.name}\n")
        }.trim()

        val intent = Intent(Intent.ACTION_INSERT).apply {
            data = CalendarContract.Events.CONTENT_URI
            putExtra(CalendarContract.Events.TITLE, "Follow up: ${lead.name}")
            putExtra(CalendarContract.Events.DESCRIPTION, description)
            putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, startMillis)
            putExtra(CalendarContract.EXTRA_EVENT_END_TIME, endMillis)
            putExtra(CalendarContract.Events.HAS_ALARM, true)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        // Prefer Google Calendar if installed
        val googleCalPkg = "com.google.android.calendar"
        val isGoogleCalInstalled = try {
            context.packageManager.getPackageInfo(googleCalPkg, 0)
            true
        } catch (_: Exception) {
            false
        }

        if (isGoogleCalInstalled) {
            intent.setPackage(googleCalPkg)
        }

        try {
            context.startActivity(intent)
        } catch (_: Exception) {
            // Retry without package restriction if Google Calendar rejected it
            intent.setPackage(null)
            try {
                context.startActivity(intent)
            } catch (_: Exception) {
                Toast.makeText(context, "No calendar app found", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun formatWhatsAppNumber(raw: String): String {
        val trimmed = raw.trim()
        val digits = trimmed.filter { it.isDigit() }
        if (digits.isEmpty()) return ""
        return if (!trimmed.startsWith("+") && digits.length == 10) {
            "91$digits"
        } else {
            digits
        }
    }
}
