package com.caloriebuddy.app.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.caloriebuddy.app.data.local.TokenStore
import com.caloriebuddy.app.data.remote.ChatMessageDto
import com.caloriebuddy.app.data.remote.ChatMessageRequest
import com.caloriebuddy.app.data.remote.DashboardResponse
import com.caloriebuddy.app.data.remote.FoodItemDto
import com.caloriebuddy.app.data.remote.GoalsDto
import com.caloriebuddy.app.data.remote.LoginRequest
import com.caloriebuddy.app.data.remote.MealCreateRequest
import com.caloriebuddy.app.data.remote.RegisterRequest
import com.caloriebuddy.app.data.remote.RetrofitClient
import com.caloriebuddy.app.data.remote.UserDto
import com.caloriebuddy.app.data.remote.WaterAddRequest
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.json.JSONObject
import retrofit2.HttpException
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeFormatter

data class FeaturedMeal(
    val title: String,
    val description: String,
    val calories: Double,
    val proteinG: Double,
    val carbsG: Double,
    val fatG: Double,
    val imageUrl: String
)

val FEATURED_MEALS = listOf(
    FeaturedMeal(
        "Paneer Tikka Quinoa Bowl",
        "Char-grilled spiced paneer cubes over fluffy quinoa, roasted bell peppers, and mint yogurt drizzle.",
        465.0, 28.0, 42.0, 19.0,
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80"
    ),
    FeaturedMeal(
        "Masala Oats with Boiled Eggs",
        "Savory rolled oats simmered with turmeric, peas, tomatoes, and topped with two protein-rich eggs.",
        380.0, 21.0, 44.0, 12.5,
        "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=80"
    ),
    FeaturedMeal(
        "Grilled Chicken & Avocado Salad",
        "Herb-marinated chicken breast sliced over crisp greens, ripe avocado, cherry tomatoes, and lemon vinaigrette.",
        440.0, 38.0, 14.0, 26.0,
        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80"
    ),
    FeaturedMeal(
        "Moong Dal Chilla with Mint Chutney",
        "Golden savory lentil crepes stuffed with grated paneer and served with fresh coriander-mint chutney.",
        345.0, 19.5, 41.0, 10.0,
        "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=80"
    ),
    FeaturedMeal(
        "Greek Yogurt Berry Parfait",
        "Thick strained Greek yogurt layered with blueberries, strawberries, chia seeds, and toasted almonds.",
        310.0, 20.0, 34.0, 10.5,
        "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=80"
    ),
    FeaturedMeal(
        "Soya Chunks Pulao with Raita",
        "Aromatic basmati rice tossed with high-protein soya chunks, whole spices, and cooling cucumber raita.",
        455.0, 31.0, 56.0, 10.0,
        "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80"
    )
)

data class MainUiState(
    val initializing: Boolean = true,
    val loading: Boolean = false,
    val user: UserDto? = null,
    val goals: GoalsDto? = null,
    val dashboard: DashboardResponse = DashboardResponse(),
    val featuredMeal: FeaturedMeal = FEATURED_MEALS.random(),
    val foodSearchResults: List<FoodItemDto> = emptyList(),
    val chatMessages: List<ChatMessageDto> = emptyList(),
    val chatSending: Boolean = false,
    val baseUrl: String = "",
    val errorMessage: String? = null,
    val statusMessage: String? = null
)

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val tokenStore = TokenStore(application)
    private val _uiState = MutableStateFlow(MainUiState(baseUrl = tokenStore.getBaseUrl()))
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    init {
        restoreSession()
    }

    private fun api() = RetrofitClient.getApi(tokenStore)

    private fun extractError(e: Throwable): String {
        if (e is HttpException) {
            val body = e.response()?.errorBody()?.string()
            if (!body.isNullOrBlank()) {
                try {
                    val json = JSONObject(body)
                    if (json.has("detail")) return json.getString("detail")
                } catch (_: Exception) {
                }
            }
            return "Server error (${e.code()})"
        }
        return e.localizedMessage ?: "Unable to connect to CalorieBuddy server."
    }

    fun clearMessages() {
        _uiState.update { it.copy(errorMessage = null, statusMessage = null) }
    }

    fun updateServerUrl(newUrl: String) {
        tokenStore.saveBaseUrl(newUrl)
        RetrofitClient.reset()
        _uiState.update {
            it.copy(
                baseUrl = tokenStore.getBaseUrl(),
                statusMessage = "Server URL updated to ${tokenStore.getBaseUrl()}"
            )
        }
    }

    fun restoreSession() {
        val token = tokenStore.getToken()
        if (token.isNullOrBlank()) {
            _uiState.update { it.copy(initializing = false, user = null) }
            return
        }
        viewModelScope.launch {
            try {
                val me = api().getMe()
                _uiState.update { it.copy(user = me.user, goals = me.goals, initializing = false) }
                refreshAll()
            } catch (_: Exception) {
                tokenStore.clearToken()
                _uiState.update { it.copy(initializing = false, user = null) }
            }
        }
    }

    fun login(email: String, password: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(loading = true, errorMessage = null) }
            try {
                val res = api().login(LoginRequest(email.trim(), password))
                tokenStore.saveToken(res.accessToken)
                _uiState.update {
                    it.copy(
                        loading = false,
                        user = res.user,
                        goals = res.goals,
                        statusMessage = "Welcome back, ${res.user.name}!"
                    )
                }
                refreshAll()
            } catch (e: Exception) {
                _uiState.update { it.copy(loading = false, errorMessage = extractError(e)) }
            }
        }
    }

    fun register(name: String, email: String, password: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(loading = true, errorMessage = null) }
            try {
                val res = api().register(
                    RegisterRequest(
                        name = name.trim(),
                        email = email.trim(),
                        password = password
                    )
                )
                tokenStore.saveToken(res.accessToken)
                _uiState.update {
                    it.copy(
                        loading = false,
                        user = res.user,
                        goals = res.goals,
                        statusMessage = "Account created for ${res.user.name}!"
                    )
                }
                refreshAll()
            } catch (e: Exception) {
                _uiState.update { it.copy(loading = false, errorMessage = extractError(e)) }
            }
        }
    }

    fun logout() {
        viewModelScope.launch {
            try {
                api().logout()
            } catch (_: Exception) {
            }
            tokenStore.clearToken()
            _uiState.update {
                MainUiState(
                    initializing = false,
                    baseUrl = tokenStore.getBaseUrl(),
                    featuredMeal = FEATURED_MEALS.random()
                )
            }
        }
    }

    fun refreshAll() {
        viewModelScope.launch {
            try {
                val today = LocalDate.now().toString()
                val dash = api().getDashboard(today)
                val chat = api().getChatHistory()
                val foods = api().searchFood("")
                _uiState.update {
                    it.copy(
                        dashboard = dash,
                        goals = dash.goals,
                        chatMessages = chat.messages,
                        foodSearchResults = foods.items
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = extractError(e)) }
            }
        }
    }

    fun shuffleFeaturedMeal() {
        val current = _uiState.value.featuredMeal
        val candidates = FEATURED_MEALS.filter { it.title != current.title }
        _uiState.update { it.copy(featuredMeal = candidates.random()) }
    }

    fun logFeaturedMeal() {
        val meal = _uiState.value.featuredMeal
        logMeal(
            name = meal.title,
            category = defaultCategoryForTime(),
            calories = meal.calories,
            proteinG = meal.proteinG,
            carbsG = meal.carbsG,
            fatG = meal.fatG
        )
    }

    fun logFoodItem(item: FoodItemDto, category: String) {
        logMeal(
            name = item.name,
            category = category,
            calories = item.calories,
            proteinG = item.proteinG,
            carbsG = item.carbsG,
            fatG = item.fatG
        )
    }

    fun logMeal(
        name: String,
        category: String,
        calories: Double,
        proteinG: Double,
        carbsG: Double,
        fatG: Double
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(loading = true, errorMessage = null) }
            try {
                val today = LocalDate.now().toString()
                val nowTime = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"))
                api().createMeal(
                    MealCreateRequest(
                        foodName = name,
                        category = category,
                        mealDate = today,
                        mealTime = nowTime,
                        calories = calories,
                        proteinG = proteinG,
                        carbsG = carbsG,
                        fatG = fatG
                    )
                )
                val dash = api().getDashboard(today)
                _uiState.update {
                    it.copy(
                        loading = false,
                        dashboard = dash,
                        statusMessage = "Logged $name (${calories.toInt()} kcal)"
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(loading = false, errorMessage = extractError(e)) }
            }
        }
    }

    fun deleteMeal(mealId: String) {
        viewModelScope.launch {
            try {
                api().deleteMeal(mealId)
                val dash = api().getDashboard(LocalDate.now().toString())
                _uiState.update {
                    it.copy(dashboard = dash, statusMessage = "Meal removed from diary")
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = extractError(e)) }
            }
        }
    }

    fun addWater(amountMl: Int = 250) {
        viewModelScope.launch {
            try {
                val today = LocalDate.now().toString()
                api().addWater(WaterAddRequest(date = today, amountMl = amountMl))
                val dash = api().getDashboard(today)
                _uiState.update {
                    it.copy(dashboard = dash, statusMessage = "+$amountMl ml water added!")
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = extractError(e)) }
            }
        }
    }

    fun searchFoods(query: String) {
        viewModelScope.launch {
            try {
                val res = api().searchFood(query)
                _uiState.update { it.copy(foodSearchResults = res.items) }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = extractError(e)) }
            }
        }
    }

    fun sendChatMessage(message: String) {
        if (message.isBlank()) return
        viewModelScope.launch {
            _uiState.update { it.copy(chatSending = true, errorMessage = null) }
            try {
                val res = api().sendChatMessage(ChatMessageRequest(message.trim()))
                _uiState.update {
                    it.copy(
                        chatSending = false,
                        chatMessages = it.chatMessages + res.userMessage + res.assistantMessage
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(chatSending = false, errorMessage = extractError(e)) }
            }
        }
    }

    fun clearChat() {
        viewModelScope.launch {
            try {
                api().clearChatHistory()
                _uiState.update { it.copy(chatMessages = emptyList(), statusMessage = "Chat cleared") }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = extractError(e)) }
            }
        }
    }

    private fun defaultCategoryForTime(): String {
        val hour = LocalTime.now().hour
        return when {
            hour < 11 -> "Breakfast"
            hour < 16 -> "Lunch"
            hour < 19 -> "Evening Snacks"
            else -> "Dinner"
        }
    }
}
