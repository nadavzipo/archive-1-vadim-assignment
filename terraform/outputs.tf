output "droplet_ip" {
  description = "IPv4 address of the Droplet"
  value       = digitalocean_droplet.web.ipv4_address
}

output "droplet_ipv6" {
  description = "IPv6 address of the Droplet"
  value       = digitalocean_droplet.web.ipv6_address
}

output "droplet_id" {
  description = "ID of the Droplet"
  value       = digitalocean_droplet.web.id
}

output "droplet_name" {
  description = "Name of the Droplet"
  value       = digitalocean_droplet.web.name
}

output "droplet_region" {
  description = "Region of the Droplet"
  value       = digitalocean_droplet.web.region
}

output "droplet_size" {
  description = "Size of the Droplet"
  value       = digitalocean_droplet.web.size
}

output "ssh_command" {
  description = "SSH command to connect to the Droplet"
  value       = "ssh root@${digitalocean_droplet.web.ipv4_address}"
}

output "api_url" {
  description = "URL to access the SkyPulse API"
  value       = "http://${digitalocean_droplet.web.ipv4_address}:3000"
}

output "health_check_url" {
  description = "Health check endpoint URL"
  value       = "http://${digitalocean_droplet.web.ipv4_address}:3000/health"
}

output "activity_score_api_example" {
  description = "Example API call for activity score"
  value       = "curl 'http://${digitalocean_droplet.web.ipv4_address}:3000/api/v1/activity-score?lat=40.71&lon=-74.01'"
}

output "firewall_id" {
  description = "ID of the Firewall"
  value       = digitalocean_firewall.web.id
}

output "firewall_name" {
  description = "Name of the Firewall"
  value       = digitalocean_firewall.web.name
}
