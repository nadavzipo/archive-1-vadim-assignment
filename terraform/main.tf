terraform {
  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.0"
    }
  }
  required_version = ">= 1.0"
}

provider "digitalocean" {
  token = var.do_token
}

# Data source to get latest Ubuntu image
data "digitalocean_image" "ubuntu" {
  slug = "ubuntu-22-04-x64"
}

# Create SSH key for droplet access
resource "digitalocean_ssh_key" "main" {
  name       = "skypulse-key"
  public_key = var.ssh_public_key
}

# Create Droplet for hosting the application
resource "digitalocean_droplet" "web" {
  image              = data.digitalocean_image.ubuntu.id
  name               = var.droplet_name
  region             = var.region
  size               = var.droplet_size
  backups            = var.enable_backups
  ipv6               = true
  monitoring         = true
  private_networking = false
  ssh_keys           = [digitalocean_ssh_key.main.fingerprint]

  # User data script for initial setup
  user_data = base64encode(templatefile("${path.module}/user_data.sh", {
    github_repo = var.github_repo
    app_name    = var.droplet_name
  }))

  tags = ["skypulse", "production", "nodejs"]

  lifecycle {
    create_before_destroy = true
  }
}

# Create Firewall for security
resource "digitalocean_firewall" "web" {
  name = "skypulse-firewall"

  # Allow SSH from specified IPs
  inbound_rule {
    protocol         = "tcp"
    port_range       = "22"
    source_addresses = var.allowed_ssh_ips
  }

  # Allow HTTP from anywhere
  inbound_rule {
    protocol         = "tcp"
    port_range       = "80"
    source_addresses = ["0.0.0.0/0", "::/0"]
  }

  # Allow HTTPS from anywhere
  inbound_rule {
    protocol         = "tcp"
    port_range       = "443"
    source_addresses = ["0.0.0.0/0", "::/0"]
  }

  # Allow application port 3000
  inbound_rule {
    protocol         = "tcp"
    port_range       = "3000"
    source_addresses = ["0.0.0.0/0", "::/0"]
  }

  # Allow ping/ICMP
  inbound_rule {
    protocol         = "icmp"
    source_addresses = ["0.0.0.0/0", "::/0"]
  }

  # Allow all outbound traffic
  outbound_rule {
    protocol              = "tcp"
    port_range            = "all"
    destination_addresses = ["0.0.0.0/0", "::/0"]
  }

  outbound_rule {
    protocol              = "udp"
    port_range            = "all"
    destination_addresses = ["0.0.0.0/0", "::/0"]
  }

  outbound_rule {
    protocol              = "icmp"
    destination_addresses = ["0.0.0.0/0", "::/0"]
  }

  # Attach firewall to droplet
  droplet_ids = [digitalocean_droplet.web.id]

  depends_on = [digitalocean_droplet.web]
}

# Create a reserved static IP (optional, commented out by default)
# resource "digitalocean_reserved_ip" "web" {
#   droplet_id = digitalocean_droplet.web.id
#   region     = digitalocean_droplet.web.region
# }

# Output the droplet details for easy access
output "droplet_info" {
  value = {
    id          = digitalocean_droplet.web.id
    name        = digitalocean_droplet.web.name
    ipv4        = digitalocean_droplet.web.ipv4_address
    region      = digitalocean_droplet.web.region
    size        = digitalocean_droplet.web.size
    memory      = digitalocean_droplet.memory
    vcpus       = digitalocean_droplet.vcpus
    disk        = digitalocean_droplet.disk
  }
}
