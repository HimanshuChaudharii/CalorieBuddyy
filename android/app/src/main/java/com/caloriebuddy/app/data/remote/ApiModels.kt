package com.caloriebuddy.app.data.remote

import com.google.gson.annotations.SerializedName

data class LoginRequest(
    val email: String,
    val password: String
)

data class RegisterRequest(
    val name: String,
    val email: String,
    val password: String,
    val age: Int = 26,
    val gender: String = "Prefer not to say",
    @SerializedName("height_cm") val heightCm: Double = 170.0,
    @SerializedName("weight_kg") val weightKg: Double = 68.0,
    @SerializedName("activity_level") val activityLevel: String = "Moderately Active",
    @SerializedName("daily_activity_minutes") val dailyActivityMinutes: Int = 30,
    @SerializedName("dietary_preference") val dietaryPreference: String = "Vegetarian",
    @SerializedName("health_goal") val healthGoal: String = "Maintenance"
)

data class AuthResponse(
    @SerializedName("access_token") val accessToken: String,
    @SerializedName("token_type") val tokenType: String,
    val user: UserDto,
    val goals: GoalsDto
)

data class MeResponse(
    val user: UserDto,
    val goals: GoalsDto
)

data class UserDto(
    val id: String = "",
    val name: String = "",
    val email: String = "",
    val age: Int = 26,
    val gender: String = "",
    @SerializedName("height_cm") val heightCm: Double = 170.0,
    @SerializedName("weight_kg") val weightKg: Double = 68.0,
    @SerializedName("activity_level") val activityLevel: String = "",
    @SerializedName("dietary_preference") val dietaryPreference: String = "",
    @SerializedName("health_goal") val healthGoal: String = "",
    @SerializedName("water_goal_ml") val waterGoalMl: Int = 2500
)

data class GoalsDto(
    @SerializedName("calories_target") val caloriesTarget: Double = 2000.0,
    @SerializedName("protein_g") val proteinG: Double = 90.0,
    @SerializedName("carbs_g") val carbsG: Double = 230.0,
    @SerializedName("fat_g") val fatG: Double = 65.0,
    @SerializedName("fiber_g") val fiberG: Double = 30.0,
    @SerializedName("sugar_limit_g") val sugarLimitG: Double = 35.0,
    @SerializedName("water_ml") val waterMl: Int = 2500
)

data class ConsumedSummaryDto(
    val calories: Double = 0.0,
    @SerializedName("protein_g") val proteinG: Double = 0.0,
    @SerializedName("carbs_g") val carbsG: Double = 0.0,
    @SerializedName("fat_g") val fatG: Double = 0.0,
    @SerializedName("fiber_g") val fiberG: Double = 0.0,
    @SerializedName("sugar_g") val sugarG: Double = 0.0,
    @SerializedName("sodium_mg") val sodiumMg: Double = 0.0
)

data class MealDto(
    val id: String = "",
    @SerializedName("food_name") val foodName: String = "",
    val category: String = "Lunch",
    @SerializedName("meal_date") val mealDate: String = "",
    @SerializedName("meal_time") val mealTime: String = "",
    @SerializedName("serving_description") val servingDescription: String = "1 serving",
    val calories: Double = 0.0,
    @SerializedName("protein_g") val proteinG: Double = 0.0,
    @SerializedName("carbs_g") val carbsG: Double = 0.0,
    @SerializedName("fat_g") val fatG: Double = 0.0,
    @SerializedName("fiber_g") val fiberG: Double = 0.0,
    @SerializedName("sugar_g") val sugarG: Double = 0.0,
    @SerializedName("is_favorite") val isFavorite: Boolean = false
)

data class MealCreateRequest(
    @SerializedName("food_name") val foodName: String,
    val category: String,
    @SerializedName("meal_date") val mealDate: String,
    @SerializedName("meal_time") val mealTime: String,
    @SerializedName("serving_description") val servingDescription: String = "1 serving",
    @SerializedName("serving_grams") val servingGrams: Double = 250.0,
    val quantity: Double = 1.0,
    val calories: Double,
    @SerializedName("protein_g") val proteinG: Double,
    @SerializedName("carbs_g") val carbsG: Double,
    @SerializedName("fat_g") val fatG: Double,
    @SerializedName("fiber_g") val fiberG: Double = 4.0,
    @SerializedName("sugar_g") val sugarG: Double = 3.0,
    @SerializedName("sodium_mg") val sodiumMg: Double = 200.0,
    val source: String = "android_app"
)

data class MealCreateResponse(
    val meal: MealDto
)

data class HabitDto(
    val date: String = "",
    @SerializedName("water_ml") val waterMl: Int = 0,
    @SerializedName("fruit_veg_servings") val fruitVegServings: Int = 0,
    @SerializedName("activity_minutes") val activityMinutes: Int = 0,
    @SerializedName("sleep_hours") val sleepHours: Double = 0.0
)

data class WaterAddRequest(
    val date: String,
    @SerializedName("amount_ml") val amountMl: Int = 250
)

data class HabitResponse(
    val habit: HabitDto
)

data class DashboardResponse(
    val date: String = "",
    val goals: GoalsDto = GoalsDto(),
    val consumed: ConsumedSummaryDto = ConsumedSummaryDto(),
    @SerializedName("remaining_calories") val remainingCalories: Double = 2000.0,
    @SerializedName("over_calories") val overCalories: Double = 0.0,
    val meals: List<MealDto> = emptyList(),
    @SerializedName("category_breakdown") val categoryBreakdown: Map<String, Double> = emptyMap(),
    val habit: HabitDto = HabitDto(),
    @SerializedName("streak_days") val streakDays: Int = 0
)

data class FoodItemDto(
    val id: String = "",
    val name: String = "",
    val category: String = "",
    @SerializedName("serving_description") val servingDescription: String = "1 serving",
    @SerializedName("serving_grams") val servingGrams: Double = 100.0,
    val calories: Double = 0.0,
    @SerializedName("protein_g") val proteinG: Double = 0.0,
    @SerializedName("carbs_g") val carbsG: Double = 0.0,
    @SerializedName("fat_g") val fatG: Double = 0.0
)

data class FoodSearchResponse(
    val items: List<FoodItemDto> = emptyList()
)

data class ChatMessageDto(
    val id: String = "",
    val role: String = "assistant",
    val content: String = "",
    @SerializedName("created_at") val createdAt: String = ""
)

data class ChatHistoryResponse(
    val messages: List<ChatMessageDto> = emptyList()
)

data class ChatMessageRequest(
    val message: String
)

data class ChatSendResponse(
    @SerializedName("user_message") val userMessage: ChatMessageDto,
    @SerializedName("assistant_message") val assistantMessage: ChatMessageDto,
    val disclaimer: String = ""
)
