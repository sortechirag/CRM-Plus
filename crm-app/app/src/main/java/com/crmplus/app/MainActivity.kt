package com.crmplus.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.crmplus.app.ui.detail.LeadDetailScreen
import com.crmplus.app.ui.detail.LeadDetailViewModel
import com.crmplus.app.ui.leads.LeadsScreen
import com.crmplus.app.ui.leads.LeadsViewModel
import com.crmplus.app.ui.login.LoginScreen
import com.crmplus.app.ui.theme.CrmTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val app = application as CrmApplication

        setContent {
            CrmTheme {
                CrmNavHost(app = app)
            }
        }
    }
}

@Composable
private fun CrmNavHost(app: CrmApplication) {
    val navController = rememberNavController()
    val startRoute = if (app.sessionManager.isLoggedIn()) "leads" else "login"

    NavHost(navController = navController, startDestination = startRoute) {
        composable("login") {
            LoginScreen(
                repository = app.repository,
                sessionManager = app.sessionManager,
                onLoginSuccess = {
                    navController.navigate("leads") {
                        popUpTo("login") { inclusive = true }
                    }
                }
            )
        }

        composable("leads") {
            val leadsViewModel: LeadsViewModel = viewModel(
                factory = LeadsViewModel.Factory(app.repository)
            )
            LeadsScreen(
                viewModel = leadsViewModel,
                onLeadClick = { lead ->
                    navController.navigate("lead/${lead.id}")
                },
                onLoggedOut = {
                    navController.navigate("login") {
                        popUpTo("leads") { inclusive = true }
                    }
                }
            )
        }

        composable(
            route = "lead/{leadId}",
            arguments = listOf(navArgument("leadId") { type = NavType.StringType })
        ) { backStackEntry ->
            val leadId = backStackEntry.arguments?.getString("leadId").orEmpty()
            val detailViewModel: LeadDetailViewModel = viewModel(
                factory = LeadDetailViewModel.Factory(leadId, app.repository)
            )
            LeadDetailScreen(
                viewModel = detailViewModel,
                onBack = { navController.popBackStack() },
                onUnauthorized = {
                    navController.navigate("login") {
                        popUpTo("leads") { inclusive = true }
                    }
                }
            )
        }
    }
}
