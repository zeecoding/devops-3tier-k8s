data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }

  filter {
    name   = "default-for-az"
    values = ["true"]
  }
}

data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

resource "random_password" "k3s_token" {
  length  = 32
  special = false
}

resource "aws_security_group" "devops_sg" {
  name        = "${var.project_name}-sg"
  description = "Security Group for Multi-Node K3s, SonarQube, Prometheus, Grafana, and Incident Hub NodePort"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description = "Intra-cluster K3s Flannel VXLAN, Kubelet, API, and Node Exporter traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    self        = true
  }

  ingress {
    description = "SSH access"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.allowed_ssh_cidr]
  }

  ingress {
    description = "Grafana UI"
    from_port   = 3000
    to_port     = 3000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "K3s Kubernetes API"
    from_port   = 6443
    to_port     = 6443
    protocol    = "tcp"
    cidr_blocks = [var.allowed_ssh_cidr]
  }

  ingress {
    description = "Jenkins Web UI and GitHub Webhook"
    from_port   = 8080
    to_port     = 8080
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Self-hosted SonarQube"
    from_port   = 9000
    to_port     = 9000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Prometheus UI"
    from_port   = 9090
    to_port     = 9090
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Node Exporter metrics"
    from_port   = 9100
    to_port     = 9100
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Incident Hub Frontend NodePort"
    from_port   = 30080
    to_port     = 30080
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow all outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name    = "${var.project_name}-sg"
    Project = var.project_name
  }
}

resource "aws_instance" "k8s_master" {
  ami                         = data.aws_ami.ubuntu.id
  instance_type               = var.instance_type
  key_name                    = var.key_name
  vpc_security_group_ids      = [aws_security_group.devops_sg.id]
  associate_public_ip_address = true

  user_data = <<-EOF
    #!/bin/bash
    set -euo pipefail
    TOKEN=$(curl -sX PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 21600")
    PUB_IP=$(curl -sH "X-aws-ec2-metadata-token: $TOKEN" "http://169.254.169.254/latest/meta-data/public-ipv4")
    curl -sfL https://get.k3s.io | K3S_TOKEN="${random_password.k3s_token.result}" INSTALL_K3S_EXEC="server --write-kubeconfig-mode 644 --node-label tier=frontend --tls-san $PUB_IP" sh -
  EOF

  root_block_device {
    volume_type           = "gp3"
    volume_size           = var.root_volume_size
    encrypted             = true
    delete_on_termination = true
  }

  tags = {
    Name    = "k8s-master"
    Role    = "k3s-master-frontend"
    Project = var.project_name
  }
}

resource "aws_launch_template" "k8s_worker" {
  name_prefix   = "${var.project_name}-worker-"
  image_id      = data.aws_ami.ubuntu.id
  instance_type = var.instance_type
  key_name      = var.key_name

  network_interfaces {
    associate_public_ip_address = true
    security_groups             = [aws_security_group.devops_sg.id]
  }

  block_device_mappings {
    device_name = "/dev/sda1"

    ebs {
      volume_type           = "gp3"
      volume_size           = var.root_volume_size
      encrypted             = true
      delete_on_termination = true
    }
  }

  user_data = base64encode(<<-EOF
    #!/bin/bash
    set -euo pipefail

    # Install Prometheus Node Exporter for cluster observability
    NODE_EXPORTER_VER="1.8.2"
    curl -fsSL "https://github.com/prometheus/node_exporter/releases/download/v$${NODE_EXPORTER_VER}/node_exporter-$${NODE_EXPORTER_VER}.linux-amd64.tar.gz" -o /tmp/node_exporter.tar.gz
    tar -xzf /tmp/node_exporter.tar.gz -C /tmp
    mv "/tmp/node_exporter-$${NODE_EXPORTER_VER}.linux-amd64/node_exporter" /usr/local/bin/node_exporter
    chmod +x /usr/local/bin/node_exporter
    cat <<'UNIT' > /etc/systemd/system/node_exporter.service
    [Unit]
    Description=Prometheus Node Exporter
    After=network.target

    [Service]
    Type=simple
    ExecStart=/usr/local/bin/node_exporter
    Restart=always

    [Install]
    WantedBy=multi-user.target
    UNIT
    systemctl daemon-reload
    systemctl enable --now node_exporter

    # Wait until K3s master API is ready before joining
    for i in $(seq 1 60); do
      if nc -z -w 3 "${aws_instance.k8s_master.private_ip}" 6443; then
        break
      fi
      sleep 10
    done

    curl -sfL https://get.k3s.io | K3S_URL="https://${aws_instance.k8s_master.private_ip}:6443" K3S_TOKEN="${random_password.k3s_token.result}" INSTALL_K3S_EXEC="agent --node-label tier=backend" sh -
  EOF
  )

  tag_specifications {
    resource_type = "instance"
    tags = {
      Name    = "k8s-worker"
      Role    = "k3s-worker-backend"
      Project = var.project_name
    }
  }
}

resource "aws_autoscaling_group" "k8s_workers" {
  name                = "${var.project_name}-workers-asg"
  vpc_zone_identifier = data.aws_subnets.default.ids
  min_size            = var.worker_min_size
  desired_capacity    = var.worker_desired_capacity
  max_size            = var.worker_max_size
  health_check_type   = "EC2"

  launch_template {
    id      = aws_launch_template.k8s_worker.id
    version = "$Latest"
  }

  tag {
    key                 = "Name"
    value               = "k8s-worker"
    propagate_at_launch = true
  }

  tag {
    key                 = "Role"
    value               = "k3s-worker-backend"
    propagate_at_launch = true
  }

  tag {
    key                 = "Project"
    value               = var.project_name
    propagate_at_launch = true
  }

  depends_on = [aws_instance.k8s_master]
}

resource "aws_autoscaling_policy" "worker_cpu_scaling" {
  name                   = "${var.project_name}-worker-cpu-target"
  autoscaling_group_name = aws_autoscaling_group.k8s_workers.name
  policy_type            = "TargetTrackingScaling"

  target_tracking_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ASGAverageCPUUtilization"
    }
    target_value = var.worker_scale_cpu_target
  }
}

resource "aws_instance" "monitoring_server" {
  ami                         = data.aws_ami.ubuntu.id
  instance_type               = var.instance_type
  key_name                    = var.key_name
  vpc_security_group_ids      = [aws_security_group.devops_sg.id]
  associate_public_ip_address = true

  root_block_device {
    volume_type           = "gp3"
    volume_size           = var.root_volume_size
    encrypted             = true
    delete_on_termination = true
  }

  tags = {
    Name    = "monitoring-server"
    Role    = "sonarqube-prometheus-grafana"
    Project = var.project_name
  }
}
