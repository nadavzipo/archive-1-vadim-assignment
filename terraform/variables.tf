variable "do_token" {
  description = "DigitalOcean API Token (get from https://cloud.digitalocean.com/account/api/tokens)"
  type        = string
  sensitive   = true
}

variable "ssh_public_key" {
  description = "Your public SSH key content (e.g., content of ~/.ssh/id_rsa.pub)"
  type        = string
  sensitive   = true
}

variable "droplet_name" {
  description = "Name of the Droplet"
  type        = string
  default     = "skypulse-app"
}

variable "region" {
  description = "DigitalOcean region (e.g., nyc3, sfo3, lon1, sgp1, blr1)"
  type        = string
  default     = "nyc3"

  validation {
    condition     = contains(["nyc1", "nyc3", "sfo1", "sfo2", "sfo3", "lon1", "ams3", "fra1", "sgp1", "blr1", "tor1", "syd1"], var.region)
    error_message = "Region must be a valid DigitalOcean region."
  }
}

variable "droplet_size" {
  description = "Droplet size (e.g., s-1vcpu-1gb, s-1vcpu-2gb, s-2vcpu-2gb)"
  type        = string
  default     = "s-1vcpu-1gb"

  validation {
    condition     = can(regex("^s-", var.droplet_size))
    error_message = "Droplet size must start with 's-' (e.g., s-1vcpu-1gb)."
  }
}

variable "enable_backups" {
  description = "Enable automated backups"
  type        = bool
  default     = false
}

variable "github_repo" {
  description = "GitHub repository URL (e.g., https://github.com/user/repo.git)"
  type        = string
}

variable "allowed_ssh_ips" {
  description = "List of IP addresses allowed for SSH access (use your IP address for security)"
  type        = list(string)
  default     = ["0.0.0.0/0"]  # CAUTION: This allows SSH from anywhere. Restrict in production!
}

variable "tags" {
  description = "Tags to apply to resources"
  type        = list(string)
  default     = ["skypulse", "production"]
}
