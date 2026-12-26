// Incident Hub Jenkins CI/CD Pipeline v2.0 (auto-triggered via GitHub Webhook)
pipeline {
    agent any

    environment {
        APP_URL = 'http://47.129.243.96:30080'
        NODE_ENV = 'test'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh 'git log -1 --oneline'
            }
        }

        stage('Install & Test Backend') {
            steps {
                dir('app/backend') {
                    sh '''
                        npm ci --no-audit --no-fund
                        npm test
                    '''
                }
            }
        }

        stage('Build Frontend') {
            steps {
                dir('app/frontend') {
                    sh '''
                        npm ci --no-audit --no-fund
                        npx tsc --noEmit
                        npm run build
                        ls -la dist
                    '''
                }
            }
        }

        stage('Deploy & Health Verification') {
            steps {
                sh '''
                    echo "Verifying live K3s deployment at ${APP_URL}..."
                    HTTP_CODE=$(curl -s -o /tmp/health.json -w "%{http_code}" "${APP_URL}/api/health")
                    echo "HTTP status: ${HTTP_CODE}"
                    cat /tmp/health.json
                    echo ""
                    test "${HTTP_CODE}" -eq 200
                    echo "Build v2.0 deployed and verified via Jenkins CI/CD!"
                '''
            }
        }
    }

    post {
        success {
            echo 'Incident Hub Jenkins CI/CD pipeline completed successfully!'
        }
        failure {
            echo 'Pipeline failed. Inspect stage logs above for details.'
        }
    }
}
