package com.caloriebuddy.app.data.remote

import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

interface CalorieBuddyApi {

    @POST("api/auth/login")
    suspend fun login(@Body request: LoginRequest): AuthResponse

    @POST("api/auth/register")
    suspend fun register(@Body request: RegisterRequest): AuthResponse

    @GET("api/auth/me")
    suspend fun getMe(): MeResponse

    @POST("api/auth/logout")
    suspend fun logout(): Map<String, String>

    @GET("api/analytics/dashboard")
    suspend fun getDashboard(@Query("target_date") targetDate: String? = null): DashboardResponse

    @POST("api/meals")
    suspend fun createMeal(@Body request: MealCreateRequest): MealCreateResponse

    @PATCH("api/meals/{mealId}/favorite")
    suspend fun toggleFavorite(@Path("mealId") mealId: String): Map<String, Any>

    @DELETE("api/meals/{mealId}")
    suspend fun deleteMeal(@Path("mealId") mealId: String): Map<String, Any>

    @POST("api/habits/water")
    suspend fun addWater(@Body request: WaterAddRequest): HabitResponse

    @GET("api/food/search")
    suspend fun searchFood(@Query("q") query: String): FoodSearchResponse

    @GET("api/chat/history")
    suspend fun getChatHistory(): ChatHistoryResponse

    @POST("api/chat/message")
    suspend fun sendChatMessage(@Body request: ChatMessageRequest): ChatSendResponse

    @DELETE("api/chat/history")
    suspend fun clearChatHistory(): Map<String, Any>
}
