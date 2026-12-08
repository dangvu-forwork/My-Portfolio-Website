variable "vercel_api_token" {
  type      = string
  sensitive = true
  ephemeral = true
}

variable "vercel_team_id" {
  type = string
}

variable "project_name" {
  type    = string
  default = "my-portfolio-website"
}

variable "github_repository" {
  type    = string
  default = "dangvu-forwork/My-Portfolio-Website"
}

variable "supabase_url" {
  type = string
}

variable "supabase_publishable_key" {
  type = string
}

variable "development_supabase_url" {
  type = string
}

variable "development_supabase_publishable_key" {
  type = string
}

variable "supabase_service_role_key" {
  type      = string
  sensitive = true
  ephemeral = true
}

variable "development_supabase_service_role_key" {
  type      = string
  sensitive = true
  ephemeral = true
}

variable "admin_password" {
  type      = string
  sensitive = true
  ephemeral = true
}

variable "development_admin_password" {
  type      = string
  sensitive = true
  ephemeral = true
}

variable "admin_session_secret" {
  type      = string
  sensitive = true
  ephemeral = true
}

variable "development_admin_session_secret" {
  type      = string
  sensitive = true
  ephemeral = true
}

variable "secret_value_version" {
  type    = number
  default = 1
}

variable "development_secret_value_version" {
  type    = number
  default = 1
}
