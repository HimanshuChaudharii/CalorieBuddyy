package com.caloriebuddy.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.caloriebuddy.app.data.remote.DashboardResponse
import com.caloriebuddy.app.data.remote.UserDto
import com.caloriebuddy.app.ui.theme.*
import com.caloriebuddy.app.ui.viewmodel.FeaturedMeal

@Composable
fun DashboardScreen(
    user: UserDto,
    dashboard: DashboardResponse,
    featuredMeal: FeaturedMeal,
    onRefresh: () -> Unit,
    onAddWater: () -> Unit,
    onShuffleFeatured: () -> Unit,
    onLogFeatured: () -> Unit
) {
    val calTarget = dashboard.goals.caloriesTarget.coerceAtLeast(1.0)
    val calProgress = (dashboard.consumed.calories / calTarget).toFloat().coerceIn(0f, 1f)
    val waterTarget = dashboard.goals.waterMl.coerceAtLeast(1)
    val waterProgress = (dashboard.habit.waterMl.toFloat() / waterTarget).coerceIn(0f, 1f)

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(BgDeep)
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        contentPadding = PaddingValues(vertical = 16.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Hello, ${user.name.ifBlank { "Friend" }}",
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )
                    Text(
                        text = "${dashboard.streakDays} day streak • ${dashboard.date}",
                        fontSize = 12.sp,
                        color = TextSecondary
                    )
                }
                IconButton(onClick = onRefresh) {
                    Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = TextPrimary)
                }
            }
        }

        // Calorie Hero Card
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(BgCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(20.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("DAILY CALORIES", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = AccentBlue)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom
                ) {
                    Text(
                        text = "${dashboard.consumed.calories.toInt()} / ${calTarget.toInt()} kcal",
                        fontSize = 24.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = TextPrimary
                    )
                    Text(
                        text = "${dashboard.remainingCalories.toInt()} left",
                        fontSize = 13.sp,
                        color = AccentEmerald,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                LinearProgressIndicator(
                    progress = { calProgress },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(10.dp)
                        .clip(RoundedCornerShape(99.dp)),
                    color = AccentBlue,
                    trackColor = BgSurface
                )

                Spacer(Modifier.height(4.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    MacroPill("Protein", dashboard.consumed.proteinG, dashboard.goals.proteinG, AccentBlue, Modifier.weight(1f))
                    MacroPill("Carbs", dashboard.consumed.carbsG, dashboard.goals.carbsG, AccentPurple, Modifier.weight(1f))
                    MacroPill("Fats", dashboard.consumed.fatG, dashboard.goals.fatG, AccentEmerald, Modifier.weight(1f))
                }
            }
        }

        // Hydration Card
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(BgCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(20.dp))
                    .padding(16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Icon(Icons.Default.WaterDrop, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(18.dp))
                        Text("Hydration", fontWeight = FontWeight.Bold, color = TextPrimary, fontSize = 15.sp)
                    }
                    Text(
                        text = "${dashboard.habit.waterMl} / $waterTarget ml",
                        color = TextSecondary,
                        fontSize = 13.sp
                    )
                    LinearProgressIndicator(
                        progress = { waterProgress },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(7.dp)
                            .clip(RoundedCornerShape(99.dp)),
                        color = AccentEmerald,
                        trackColor = BgSurface
                    )
                }
                Spacer(Modifier.width(12.dp))
                Button(
                    onClick = onAddWater,
                    colors = ButtonDefaults.buttonColors(containerColor = AccentBlue),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("250 ml", fontWeight = FontWeight.Bold)
                }
            }
        }

        // Dynamic Featured Meal Card
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(BgCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(20.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(155.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(BgSurface)
                ) {
                    AsyncImage(
                        model = featuredMeal.imageUrl,
                        contentDescription = featuredMeal.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                    IconButton(
                        onClick = onShuffleFeatured,
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .padding(8.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(Color(0xAA0A0D12))
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = "Shuffle Meal", tint = Color.White)
                    }
                }
                Text(featuredMeal.title, fontSize = 17.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                Text(featuredMeal.description, fontSize = 12.sp, color = TextSecondary)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    InfoBadge("${featuredMeal.calories.toInt()} kcal")
                    InfoBadge("${featuredMeal.proteinG.toInt()}g Protein")
                    InfoBadge("${featuredMeal.carbsG.toInt()}g Carbs")
                }
                Button(
                    onClick = onLogFeatured,
                    colors = ButtonDefaults.buttonColors(containerColor = AccentBlue),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Log Featured Meal", fontWeight = FontWeight.Bold)
                }
            }
        }

        item {
            Text(
                text = "Today's Meals (${dashboard.meals.size})",
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold,
                color = TextPrimary
            )
        }

        if (dashboard.meals.isEmpty()) {
            item {
                Text(
                    text = "No meals logged yet today. Log the Featured Meal or add from Diary!",
                    fontSize = 13.sp,
                    color = TextSecondary
                )
            }
        } else {
            items(dashboard.meals) { meal ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(BgCard)
                        .border(1.dp, BorderSubtle, RoundedCornerShape(14.dp))
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(meal.foodName, fontWeight = FontWeight.SemiBold, color = TextPrimary, fontSize = 14.sp)
                        Text("${meal.category} • ${meal.mealTime}", color = TextSecondary, fontSize = 12.sp)
                    }
                    Text("${meal.calories.toInt()} kcal", fontWeight = FontWeight.Bold, color = AccentAmber)
                }
            }
        }
    }
}

@Composable
private fun MacroPill(
    label: String,
    value: Double,
    target: Double,
    color: Color,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(BgSurface)
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Text(label, fontSize = 11.sp, color = TextSecondary)
        Text("${value.toInt()}/${target.toInt()}g", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = color)
    }
}

@Composable
private fun InfoBadge(text: String) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(99.dp))
            .background(BgSurface)
            .padding(horizontal = 10.dp, vertical = 5.dp)
    ) {
        Text(text, fontSize = 11.sp, color = TextPrimary, fontWeight = FontWeight.SemiBold)
    }
}
