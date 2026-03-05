#!/bin/bash
set -e

echo "======================================"
echo "SkyPulse Application Setup Script"
echo "======================================"

# Update system
echo "[1/6] Updating system packages..."
apt-get update
apt-get upgrade -y
apt-get install -y curl wget git

# Install Docker
echo "[2/6] Installing Docker..."
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
rm get-docker.sh

# Install Docker Compose
echo "[3/6] Installing Docker Compose..."
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Add root user to docker group
usermod -aG docker root || true

# Clone repository
echo "[4/6] Cloning application repository..."
cd /root
git clone ${github_repo} app
cd app

# Start application with Docker Compose
echo "[5/6] Starting application with Docker Compose..."
docker-compose up -d

# Wait for application to start
echo "[6/6] Waiting for application to be ready..."
sleep 10

# Verify application is running
if curl -f http://localhost:3000/health > /dev/null 2>&1; then
  echo ""
  echo "======================================"
  echo "✅ Setup Completed Successfully!"
  echo "======================================"
  echo ""
  echo "Application: ${app_name}"
  echo "Access URL: http://$(hostname -I | awk '{print $1}'):3000"
  echo "Health Check: http://$(hostname -I | awk '{print $1}'):3000/health"
  echo "API Example: http://$(hostname -I | awk '{print $1}'):3000/api/v1/activity-score?lat=40.71&lon=-74.01"
  echo ""
  echo "View logs with: docker-compose logs -f"
  echo ""
else
  echo "❌ Application failed to start. Check logs with: docker-compose logs"
  exit 1
fi
