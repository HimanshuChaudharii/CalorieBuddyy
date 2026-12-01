package com.caloriebuddy.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val BgDeep = Color(0xFF0A0D12)
val BgCard = Color(0xFF141923)
val BgSurface = Color(0xFF1B2230)
val AccentBlue = Color(0xFF3B66F5)
val AccentEmerald = Color(0xFF10B981)
val AccentAmber = Color(0xFFF59E0B)
val AccentPurple = Color(0xFF8B5CF6)
val TextPrimary = Color(0xFFF0F3F0)
val TextSecondary = Color(0xFF92A696)
val BorderSubtle = Color(0x14FFFFFF)

private val CalorieBuddyDarkScheme = darkColorScheme(
    primary = AccentBlue,
    secondary = AccentEmerald,
    tertiary = AccentAmber,
    background = BgDeep,
    surface = BgCard,
    surfaceVariant = BgSurface,
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = TextPrimary,
    onSurface = TextPrimary,
    onSurfaceVariant = TextSecondary,
    outline = BorderSubtle
)

@Composable
fun CalorieBuddyTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = CalorieBuddyDarkScheme,
        content = content
    )
}
