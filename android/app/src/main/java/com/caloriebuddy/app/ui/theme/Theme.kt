package com.caloriebuddy.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val BgDeep = Color(0xFF121315)
val BgCard = Color(0xFF1C1E22)
val BgSurface = Color(0xFF24272D)
val AccentOrange = Color(0xFFFF6B2C)
val AccentBlue = Color(0xFF3B82F6)
val AccentEmerald = Color(0xFF10B981)
val AccentAmber = Color(0xFFFF6B2C)
val AccentPurple = Color(0xFF3B82F6)
val TextPrimary = Color(0xFFFFFFFF)
val TextSecondary = Color(0xFF8E929B)
val BorderSubtle = Color(0xFF2A2D34)

private val CalorieBuddyDarkScheme = darkColorScheme(
    primary = AccentOrange,
    secondary = AccentBlue,
    tertiary = AccentEmerald,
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
