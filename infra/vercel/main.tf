resource "vercel_project" "portfolio" {
  name           = var.project_name
  framework      = "react-router"
  root_directory = "website"
  node_version   = "22.x"
  team_id        = var.vercel_team_id

  git_repository = {
    type = "github"
    repo = var.github_repository
  }
}

resource "vercel_project_environment_variable" "frontend_supabase_url" {
  project_id = vercel_project.portfolio.id
  key        = "VITE_SUPABASE_URL"
  value      = var.supabase_url
  target     = ["production"]
  sensitive  = false
}

resource "vercel_project_environment_variable" "frontend_publishable_key" {
  project_id = vercel_project.portfolio.id
  key        = "VITE_SUPABASE_ANON_KEY"
  value      = var.supabase_publishable_key
  target     = ["production"]
  sensitive  = false
}

resource "vercel_project_environment_variable" "development_frontend_supabase_url" {
  project_id = vercel_project.portfolio.id
  key        = "VITE_SUPABASE_URL"
  value      = var.development_supabase_url
  target     = ["preview"]
  sensitive  = false
}

resource "vercel_project_environment_variable" "development_frontend_publishable_key" {
  project_id = vercel_project.portfolio.id
  key        = "VITE_SUPABASE_ANON_KEY"
  value      = var.development_supabase_publishable_key
  target     = ["preview"]
  sensitive  = false
}

resource "vercel_project_environment_variable" "api_supabase_url" {
  project_id = vercel_project.portfolio.id
  key        = "SUPABASE_URL"
  value      = var.supabase_url
  target     = ["production"]
  sensitive  = false
}

resource "vercel_project_environment_variable" "api_service_role_key" {
  project_id       = vercel_project.portfolio.id
  key              = "SUPABASE_SERVICE_ROLE_KEY"
  value_wo         = var.supabase_service_role_key
  value_wo_version = var.secret_value_version
  target           = ["production"]
  sensitive        = true
  visibility       = "secret"
}

resource "vercel_project_environment_variable" "development_api_supabase_url" {
  project_id = vercel_project.portfolio.id
  key        = "SUPABASE_URL"
  value      = var.development_supabase_url
  target     = ["preview"]
  sensitive  = false
}

resource "vercel_project_environment_variable" "development_api_service_role_key" {
  project_id       = vercel_project.portfolio.id
  key              = "SUPABASE_SERVICE_ROLE_KEY"
  value_wo         = var.development_supabase_service_role_key
  value_wo_version = var.development_secret_value_version
  target           = ["preview"]
  sensitive        = true
  visibility       = "secret"
}

resource "vercel_project_environment_variable" "admin_password" {
  project_id       = vercel_project.portfolio.id
  key              = "ADMIN_PASSWORD"
  value_wo         = var.admin_password
  value_wo_version = var.secret_value_version
  target           = ["production"]
  sensitive        = true
  visibility       = "secret"
}

resource "vercel_project_environment_variable" "development_admin_password" {
  project_id       = vercel_project.portfolio.id
  key              = "ADMIN_PASSWORD"
  value_wo         = var.development_admin_password
  value_wo_version = var.development_secret_value_version
  target           = ["preview"]
  sensitive        = true
  visibility       = "secret"
}

resource "vercel_project_environment_variable" "admin_session_secret" {
  project_id       = vercel_project.portfolio.id
  key              = "ADMIN_SESSION_SECRET"
  value_wo         = var.admin_session_secret
  value_wo_version = var.secret_value_version
  target           = ["production"]
  sensitive        = true
  visibility       = "secret"
}

resource "vercel_project_environment_variable" "development_admin_session_secret" {
  project_id       = vercel_project.portfolio.id
  key              = "ADMIN_SESSION_SECRET"
  value_wo         = var.development_admin_session_secret
  value_wo_version = var.development_secret_value_version
  target           = ["preview"]
  sensitive        = true
  visibility       = "secret"
}
