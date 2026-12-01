package com.caloriebuddy.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.caloriebuddy.app.data.remote.GoalsDto
import com.caloriebuddy.app.data.remote.UserDto
import com.caloriebuddy.app.ui.theme.*

@Composable
fun ProfileScreen(
    user: UserDto,
    goals: GoalsDto?,
    baseUrl: String,
    onUpdateServerUrl: (String) -> Unit,
    onLogout: () -> Unit
) {
    var serverInput by remember(baseUrl) { mutableStateOf(baseUrl) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgDeep)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Profile & Settings", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = TextPrimary)

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(BgCard)
                .border(1.dp, BorderSubtle, RoundedCornerShape(18.dp))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(user.name, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
            Text(user.email, fontSize = 13.sp, color = TextSecondary)
            Text("Goal: ${user.healthGoal.ifBlank { "Maintenance" }} • Diet: ${user.dietaryPreference.ifBlank { "Balanced" }}", fontSize = 12.sp, color = AccentEmerald)
        }

        if (goals != null) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(BgCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text("Daily Targets", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                Text("Calories: ${goals.caloriesTarget.toInt()} kcal", color = TextSecondary, fontSize = 13.sp)
                Text("Protein: ${goals.proteinG.toInt()}g • Carbs: ${goals.carbsG.toInt()}g • Fat: ${goals.fatG.toInt()}g", color = TextSecondary, fontSize = 13.sp)
                Text("Water: ${goals.waterMl} ml", color = TextSecondary, fontSize = 13.sp)
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(BgCard)
                .border(1.dp, BorderSubtle, RoundedCornerShape(18.dp))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text("Backend REST API URL", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
            OutlinedTextField(
                value = serverInput,
                onValueChange = { serverInput = it },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            Button(
                onClick = { onUpdateServerUrl(serverInput) },
                colors = ButtonDefaults.buttonColors(containerColor = AccentBlue)
            ) {
                Text("Save API URL")
            }
        }

        Spacer(Modifier.weight(1f))

        Button(
            onClick = onLogout,
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626)),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
        ) {
            Text("Sign Out", fontWeight = FontWeight.Bold, color = Color.White)
        }
    }
}
