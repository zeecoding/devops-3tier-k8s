output "k8s_master_public_ip" {
  description = "Public IP of k8s-master (Control Plane + Frontend + PostgreSQL)"
  value       = aws_instance.k8s_master.public_ip
}

output "k8s_master_private_ip" {
  description = "Private IP of k8s-master inside default VPC"
  value       = aws_instance.k8s_master.private_ip
}

output "monitoring_server_public_ip" {
  description = "Public IP of monitoring-server"
  value       = aws_instance.monitoring_server.public_ip
}

output "worker_asg_name" {
  description = "Auto Scaling Group name for K3s worker EC2 nodes"
  value       = aws_autoscaling_group.k8s_workers.name
}

output "app_url" {
  description = "Incident Hub live NodePort URL"
  value       = "http://${aws_instance.k8s_master.public_ip}:30080"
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
