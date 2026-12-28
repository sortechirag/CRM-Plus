package com.crmplus.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object CrmColors {
    val Primary = Color(0xFF2563EB)       // Crisp Royal Blue
    val PrimaryDark = Color(0xFF1D4ED8)
    val Background = Color(0xFFF8FAFC)    // Clean Slate 50
    val Surface = Color(0xFFFFFFFF)
    val SurfaceVariant = Color(0xFFF1F5F9)
    val Border = Color(0xFFE2E8F0)
    val TextPrimary = Color(0xFF0F172A)   // Slate 900
    val TextSecondary = Color(0xFF64748B) // Slate 500
    val TextMuted = Color(0xFF94A3B8)

    val CallGreen = Color(0xFF16A34A)
    val CallBg = Color(0xFFDCFCE7)
    val WhatsAppGreen = Color(0xFF15803D)
    val WhatsAppBg = Color(0xFFD1FAE5)
    val NoteIndigo = Color(0xFF4F46E5)
    val NoteBg = Color(0xFFE0E7FF)
    val FollowUpAmber = Color(0xFFD97706)
    val FollowUpBg = Color(0xFFFEF3C7)
    val ErrorRed = Color(0xFFDC2626)
}

private val LightColorScheme = lightColorScheme(
    primary = CrmColors.Primary,
    onPrimary = Color.White,
    secondary = CrmColors.NoteIndigo,
    onSecondary = Color.White,
    background = CrmColors.Background,
    onBackground = CrmColors.TextPrimary,
    surface = CrmColors.Surface,
    onSurface = CrmColors.TextPrimary,
    surfaceVariant = CrmColors.SurfaceVariant,
    onSurfaceVariant = CrmColors.TextSecondary,
    outline = CrmColors.Border,
    error = CrmColors.ErrorRed
)

private val CrmTypography = Typography(
    titleLarge = TextStyle(
        fontSize = 22.sp,
        fontWeight = FontWeight.Bold,
        color = CrmColors.TextPrimary
    ),
    titleMedium = TextStyle(
        fontSize = 16.sp,
        fontWeight = FontWeight.SemiBold,
        color = CrmColors.TextPrimary
    ),
    bodyLarge = TextStyle(
        fontSize = 15.sp,
        fontWeight = FontWeight.Normal,
        color = CrmColors.TextPrimary
    ),
    bodyMedium = TextStyle(
        fontSize = 14.sp,
        fontWeight = FontWeight.Normal,
        color = CrmColors.TextSecondary
    ),
    labelMedium = TextStyle(
        fontSize = 12.sp,
        fontWeight = FontWeight.Medium,
        color = CrmColors.TextSecondary
    )
)

@Composable
fun CrmTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightColorScheme,
        typography = CrmTypography,
        content = content
    )
}
