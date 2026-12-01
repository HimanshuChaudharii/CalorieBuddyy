package com.caloriebuddy.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.caloriebuddy.app.data.remote.FoodItemDto
import com.caloriebuddy.app.data.remote.MealDto
import com.caloriebuddy.app.ui.theme.*

@Composable
fun DiaryScreen(
    meals: List<MealDto>,
    foodResults: List<FoodItemDto>,
    onSearchFood: (String) -> Unit,
    onLogFoodItem: (FoodItemDto, String) -> Unit,
    onDeleteMeal: (String) -> Unit
) {
    var query by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("Lunch") }
    val categories = listOf("Breakfast", "Lunch", "Evening Snacks", "Dinner")

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(BgDeep)
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        contentPadding = PaddingValues(vertical = 16.dp)
    ) {
        item {
            Text("Food Diary & Search", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
        }

        item {
            OutlinedTextField(
                value = query,
                onValueChange = {
                    query = it
                    onSearchFood(it)
                },
                placeholder = { Text("Search foods (e.g. Paneer, Oats, Chicken)...") },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                categories.forEach { cat ->
                    FilterChip(
                        selected = selectedCategory == cat,
                        onClick = { selectedCategory = cat },
                        label = { Text(cat, fontSize = 11.sp) }
                    )
                }
            }
        }

        item {
            Text("Today's Logged Meals", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
        }

        if (meals.isEmpty()) {
            item {
                Text("No meals logged today yet.", fontSize = 13.sp, color = TextSecondary)
            }
        } else {
            items(meals) { meal ->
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
                        Text(
                            "${meal.category} • ${meal.calories.toInt()} kcal • P ${meal.proteinG.toInt()}g",
                            color = TextSecondary,
                            fontSize = 12.sp
                        )
                    }
                    IconButton(onClick = { onDeleteMeal(meal.id) }) {
                        Icon(Icons.Default.Delete, contentDescription = "Delete", tint = TextSecondary)
                    }
                }
            }
        }

        item {
            Spacer(Modifier.height(6.dp))
            Text("Food Database (${foodResults.size})", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
        }

        items(foodResults.take(20)) { item ->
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
                    Text(item.name, fontWeight = FontWeight.SemiBold, color = TextPrimary, fontSize = 14.sp)
                    Text(
                        "${item.servingDescription} • ${item.calories.toInt()} kcal • P ${item.proteinG.toInt()}g",
                        color = TextSecondary,
                        fontSize = 12.sp
                    )
                }
                IconButton(onClick = { onLogFoodItem(item, selectedCategory) }) {
                    Icon(Icons.Default.Add, contentDescription = "Log Food", tint = AccentEmerald)
                }
            }
        }
    }
}
