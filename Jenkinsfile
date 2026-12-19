pipeline {
    agent any

    options {
        buildDiscarder(logRotator(numToKeepStr: '25'))
        disableConcurrentBuilds()
    }

    environment {
        VENV_DIR = "${WORKSPACE}/python-app/.venv"
        REPORT_REL_PATH = 'python-app/reports/junit-results.xml'
    }

    stages {
        stage('Checkout') {
            steps {
                echo '--- Stage 1: Checkout ---'
                checkout scm
                sh '''
                    set -e
                    if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
                        echo "Branch: $(git rev-parse --abbrev-ref HEAD)"
                        echo "Commit: $(git rev-parse HEAD)"
                        echo "Commit Summary: $(git log -1 --oneline)"
                    else
                        echo "Not a git working tree; using workspace files."
                    fi
                '''
            }
        }

        stage('Environment Setup') {
            steps {
                echo '--- Stage 2: Environment Setup ---'
                sh '''
                    set -e
                    python3 --version
                    if [ ! -d "${VENV_DIR}" ]; then
                        python3 -m venv "${VENV_DIR}"
                    fi
                    "${VENV_DIR}/bin/python" --version
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                echo '--- Stage 3: Install Dependencies ---'
                sh '''
                    set -e
                    "${VENV_DIR}/bin/pip" install --upgrade pip
                    "${VENV_DIR}/bin/pip" install -r "${WORKSPACE}/python-app/requirements.txt"
                '''
            }
        }

        stage('Build') {
            steps {
                echo '--- Stage 4: Build Checks ---'
                sh '''
                    set -e
                    test -f "${WORKSPACE}/python-app/calculator/__init__.py"
                    test -f "${WORKSPACE}/python-app/calculator/operations.py"
                    test -f "${WORKSPACE}/python-app/calculator/cli.py"

                    echo "Validating Python syntax across calculator package and tests..."
                    "${VENV_DIR}/bin/python" -m compileall -q "${WORKSPACE}/python-app/calculator" "${WORKSPACE}/python-app/tests"

                    echo "Verifying application module imports and CLI sanity check..."
                    cd "${WORKSPACE}/python-app"
                    "${VENV_DIR}/bin/python" -m calculator.cli add 2 3
                '''
            }
        }

        stage('Testing') {
            steps {
                echo '--- Stage 5: Testing ---'
                script {
                    sh 'mkdir -p "${WORKSPACE}/python-app/reports"'
                    def exitCode = sh(
                        script: '''
                            cd "${WORKSPACE}/python-app"
                            "${VENV_DIR}/bin/pytest" -v --junitxml=reports/junit-results.xml
                        ''',
                        returnStatus: true
                    )
                    env.PYTEST_EXIT_CODE = exitCode.toString()
                    echo "Pytest finished with exit code: ${env.PYTEST_EXIT_CODE}"
                }
            }
        }

        stage('Report') {
            steps {
                echo '--- Stage 6: Report ---'
                junit allowEmptyResults: false, testResults: "${REPORT_REL_PATH}"
                archiveArtifacts artifacts: "${REPORT_REL_PATH}", allowEmptyArchive: false, fingerprint: true
                script {
                    if (env.PYTEST_EXIT_CODE != '0') {
                        error("Pytest execution failed with exit code ${env.PYTEST_EXIT_CODE}.")
                    }
                }
            }
        }
    }

    post {
        always {
            echo "Pipeline execution finished. Duration: ${currentBuild.durationString}"
            sh '''
                rm -rf "${WORKSPACE}/python-app/.pytest_cache" || true
            '''
        }
        success {
            echo 'Build and all Pytest test cases passed.'
        }
        failure {
            echo 'Build or Pytest verification failed. Inspect JUnit test results and console output.'
        }
    }
}
