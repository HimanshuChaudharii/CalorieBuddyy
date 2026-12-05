package com.caloriebuddy.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import com.caloriebuddy.app.ui.screens.*
import com.caloriebuddy.app.ui.theme.BgCard
import com.caloriebuddy.app.ui.theme.BgDeep
import com.caloriebuddy.app.ui.theme.CalorieBuddyTheme
import com.caloriebuddy.app.ui.viewmodel.MainViewModel

private enum class NavTab(val label: String, val icon: ImageVector) {
    Dashboard("Dashboard", Icons.Default.Home),
    Diary("Diary", Icons.Default.MenuBook),
    Coach("AI Coach", Icons.Default.AutoAwesome),
    Profile("Profile", Icons.Default.Person)
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            CalorieBuddyTheme {
                CalorieBuddyApp()
            }
        }
    }
}

@Composable
fun CalorieBuddyApp(vm: MainViewModel = viewModel()) {
    val state by vm.uiState.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }
    var currentTab by remember { mutableStateOf(NavTab.Dashboard) }

    LaunchedEffect(state.errorMessage, state.statusMessage) {
        val msg = state.errorMessage ?: state.statusMessage
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            vm.clearMessages()
        }
    }

    Scaffold(
        containerColor = BgDeep,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        bottomBar = {
            if (state.user != null) {
                NavigationBar(containerColor = BgCard) {
                    NavTab.entries.forEach { tab ->
                        NavigationBarItem(
                            selected = currentTab == tab,
                            onClick = { currentTab = tab },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label) }
                        )
                    }
                }
            }
        }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(BgDeep)
                .padding(padding)
        ) {
            when {
                state.initializing -> {
                    CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
                }
                state.user == null -> {
                    AuthScreen(
                        loading = state.loading,
                        baseUrl = state.baseUrl,
                        onLogin = vm::login,
                        onRegister = vm::register,
                        onUpdateServerUrl = vm::updateServerUrl
                    )
                }
                else -> {
                    val user = state.user!!
                    when (currentTab) {
                        NavTab.Dashboard -> DashboardScreen(
                            user = user,
                            dashboard = state.dashboard,
                            featuredMeal = state.featuredMeal,
                            onRefresh = vm::refreshAll,
                            onAddWater = { vm.addWater(250) },
                            onShuffleFeatured = vm::shuffleFeaturedMeal,
                            onLogFeatured = vm::logFeaturedMeal,
                            onOpenCoach = { currentTab = NavTab.Coach }
                        )
                        NavTab.Diary -> DiaryScreen(
                            meals = state.dashboard.meals,
                            foodResults = state.foodSearchResults,
                            onSearchFood = vm::searchFoods,
                            onLogFoodItem = vm::logFoodItem,
                            onDeleteMeal = vm::deleteMeal
                        )
                        NavTab.Coach -> CoachScreen(
                            messages = state.chatMessages,
                            sending = state.chatSending,
                            onSendMessage = vm::sendChatMessage,
                            onClearChat = vm::clearChat
                        )
                        NavTab.Profile -> ProfileScreen(
                            user = user,
                            goals = state.goals,
                            baseUrl = state.baseUrl,
                            onUpdateServerUrl = vm::updateServerUrl,
                            onLogout = vm::logout
                        )
                    }
                }
            }
        }
    }
}
