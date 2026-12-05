package com.caloriebuddy.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.ui.graphics.Brush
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
    onLogFeatured: () -> Unit,
    onOpenCoach: () -> Unit = {}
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
                        text = "Hello, ${user.name.ifBlank { "Athlete" }}",
                        fontSize = 23.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = TextPrimary
                    )
                    Text(
                        text = "${dashboard.streakDays} day streak • ${dashboard.date}",
                        fontSize = 12.sp,
                        color = TextSecondary
                    )
                }
                IconButton(
                    onClick = onRefresh,
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(BgCard)
                        .border(1.dp, BorderSubtle, CircleShape)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = TextPrimary)
                }
            }
        }

        // Moody Athlete Hero Card with #121315 Gradient Fade + Tangerine Orange Metrics
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(BgCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(24.dp))
            ) {
                AsyncImage(
                    model = "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80",
                    contentDescription = "Athlete Hero",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .matchParentSize()
                )
                Box(
                    modifier = Modifier
                        .matchParentSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(
                                    Color(0x66121315),
                                    Color(0xCC121315),
                                    BgDeep
                                )
                            )
                        )
                )
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(99.dp))
                            .background(AccentOrange)
                            .padding(horizontal = 12.dp, vertical = 4.dp)
                    ) {
                        Text(
                            text = "DAILY CALORIES",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = Color.White
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Bottom
                    ) {
                        Column {
                            Text(
                                text = "${dashboard.consumed.calories.toInt()} kcal",
                                fontSize = 30.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = TextPrimary
                            )
                            Text(
                                text = "of ${calTarget.toInt()} kcal goal",
                                fontSize = 12.sp,
                                color = TextSecondary
                            )
                        }
                        Text(
                            text = "${dashboard.remainingCalories.toInt()} left",
                            fontSize = 13.sp,
                            color = AccentOrange,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    LinearProgressIndicator(
                        progress = { calProgress },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(10.dp)
                            .clip(RoundedCornerShape(99.dp)),
                        color = AccentOrange,
                        trackColor = Color(0x33FFFFFF)
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        MacroPill("Protein", dashboard.consumed.proteinG, dashboard.goals.proteinG, AccentBlue, Modifier.weight(1f))
                        MacroPill("Carbs", dashboard.consumed.carbsG, dashboard.goals.carbsG, AccentOrange, Modifier.weight(1f))
                        MacroPill("Fats", dashboard.consumed.fatG, dashboard.goals.fatG, AccentBlue, Modifier.weight(1f))
                    }
                }
            }
        }

        // Coach CalorieBuddy AI Card
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(BgCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(24.dp))
                    .padding(16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    AsyncImage(
                        model = "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=200&q=80",
                        contentDescription = "Coach CalorieBuddy AI",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .border(1.dp, BorderSubtle, RoundedCornerShape(16.dp))
                    )
                    Column {
                        Text(
                            text = "Coach CalorieBuddy AI",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary
                        )
                        Text(
                            text = "Personalized macro & meal coaching",
                            fontSize = 12.sp,
                            color = TextSecondary
                        )
                    }
                }
                Button(
                    onClick = onOpenCoach,
                    colors = ButtonDefaults.buttonColors(containerColor = AccentOrange),
                    shape = RoundedCornerShape(99.dp),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp)
                ) {
                    Text("Ask AI", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = Color.White)
                }
            }
        }

        // Hydration Card (Electric Blue Secondary Accent)
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(BgCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(24.dp))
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
                            .height(8.dp)
                            .clip(RoundedCornerShape(99.dp)),
                        color = AccentBlue,
                        trackColor = BgSurface
                    )
                }
                Spacer(Modifier.width(12.dp))
                Button(
                    onClick = onAddWater,
                    colors = ButtonDefaults.buttonColors(containerColor = AccentBlue),
                    shape = RoundedCornerShape(99.dp)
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
                    .clip(RoundedCornerShape(24.dp))
                    .background(BgCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(24.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(160.dp)
                        .clip(RoundedCornerShape(18.dp))
                        .background(BgSurface)
                ) {
                    AsyncImage(
                        model = featuredMeal.imageUrl,
                        contentDescription = featuredMeal.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                    Box(
                        modifier = Modifier
                            .matchParentSize()
                            .background(
                                Brush.verticalGradient(
                                    colors = listOf(Color.Transparent, Color(0xAA121315))
                                )
                            )
                    )
                    IconButton(
                        onClick = onShuffleFeatured,
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .padding(8.dp)
                            .clip(CircleShape)
                            .background(Color(0xAA121315))
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = "Shuffle Meal", tint = Color.White)
                    }
                }
                Text(featuredMeal.title, fontSize = 17.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                Text(featuredMeal.description, fontSize = 12.sp, color = TextSecondary)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    InfoBadge("${featuredMeal.calories.toInt()} kcal", AccentOrange)
                    InfoBadge("${featuredMeal.proteinG.toInt()}g Protein", AccentBlue)
                    InfoBadge("${featuredMeal.carbsG.toInt()}g Carbs", TextPrimary)
                }
                Button(
                    onClick = onLogFeatured,
                    colors = ButtonDefaults.buttonColors(containerColor = AccentOrange),
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Log Featured Meal", fontWeight = FontWeight.Bold, color = Color.White)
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
                        .clip(RoundedCornerShape(24.dp))
                        .background(BgCard)
                        .border(1.dp, BorderSubtle, RoundedCornerShape(24.dp))
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(meal.foodName, fontWeight = FontWeight.Bold, color = TextPrimary, fontSize = 14.sp)
                        Text("${meal.category} • ${meal.mealTime}", color = TextSecondary, fontSize = 12.sp)
                    }
                    Text("${meal.calories.toInt()} kcal", fontWeight = FontWeight.ExtraBold, color = AccentOrange)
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
            .clip(RoundedCornerShape(14.dp))
            .background(Color(0xCC1C1E22))
            .border(1.dp, BorderSubtle, RoundedCornerShape(14.dp))
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
        Text(label, fontSize = 11.sp, color = TextSecondary)
        Text("${value.toInt()}/${target.toInt()}g", fontSize = 13.sp, fontWeight = FontWeight.ExtraBold, color = color)
    }
}

@Composable
private fun InfoBadge(text: String, textColor: Color) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(99.dp))
            .background(BgSurface)
            .border(1.dp, BorderSubtle, RoundedCornerShape(99.dp))
            .padding(horizontal = 10.dp, vertical = 5.dp)
    ) {
        Text(text, fontSize = 11.sp, color = textColor, fontWeight = FontWeight.Bold)
    }
}
