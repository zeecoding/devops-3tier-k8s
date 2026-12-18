output "k8s_server_public_ip" {
  description = "Public IP of k8s-server"
  value       = aws_instance.k8s_server.public_ip
}

output "monitoring_server_public_ip" {
  description = "Public IP of monitoring-server"
  value       = aws_instance.monitoring_server.public_ip
}

output "app_url" {
  description = "Incident Hub live NodePort URL"
  value       = "http://${aws_instance.k8s_server.public_ip}:30080"
}

output "sonarqube_url" {
  description = "Self-hosted SonarQube URL"
  value       = "http://${aws_instance.monitoring_server.public_ip}:9000"
}

output "prometheus_url" {
  description = "Prometheus URL"
  value       = "http://${aws_instance.monitoring_server.public_ip}:9090"
}

output "grafana_url" {
  description = "Grafana URL"
  value       = "http://${aws_instance.monitoring_server.public_ip}:3000"
}
