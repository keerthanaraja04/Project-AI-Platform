CREATE DATABASE IF NOT EXISTS project_ai;
USE project_ai;

-- USERS
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(150) UNIQUE,
    password_hash VARCHAR(255),
    role ENUM('CLIENT','ENGINEER','ADMIN') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- CUSTOMERS
CREATE TABLE customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    company_name VARCHAR(150),
    contact_number VARCHAR(20),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- PROJECTS
CREATE TABLE projects (
    project_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT,
    project_title VARCHAR(200),
    project_description TEXT,
    domain VARCHAR(100),
    estimated_budget DECIMAL(10,2),
    estimated_duration_weeks INT,
    final_delivery_date DATE,
    status ENUM('DRAFT','APPROVED','IN_PROGRESS','COMPLETED') DEFAULT 'DRAFT',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- PROJECT APPROVALS
CREATE TABLE project_approvals (
    approval_id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT,
    approved_by INT,
    approved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    locked_scope BOOLEAN DEFAULT TRUE,
    locked_budget BOOLEAN DEFAULT TRUE,
    locked_timeline BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (project_id) REFERENCES projects(project_id),
    FOREIGN KEY (approved_by) REFERENCES users(user_id)
);

-- DOMAIN PREDICTION
CREATE TABLE project_domains (
    domain_id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT,
    predicted_domain VARCHAR(100),
    confidence_score FLOAT,
    FOREIGN KEY (project_id) REFERENCES projects(project_id)
);

-- RISK ANALYSIS
CREATE TABLE risk_analysis (
    risk_id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT,
    sprint_id INT NULL,
    risk_score FLOAT,
    risk_level ENUM('LOW','MEDIUM','HIGH'),
    risk_summary TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SPRINTS
CREATE TABLE sprints (
    sprint_id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT,
    sprint_name VARCHAR(100),
    start_date DATE,
    end_date DATE,
    status ENUM('PLANNED','ACTIVE','COMPLETED','DELAYED') DEFAULT 'PLANNED',
    FOREIGN KEY (project_id) REFERENCES projects(project_id)
);

-- MODULES
CREATE TABLE modules (
    module_id INT AUTO_INCREMENT PRIMARY KEY,
    sprint_id INT,
    module_name VARCHAR(150),
    description TEXT,
    status ENUM('PENDING','IN_PROGRESS','COMPLETED','BLOCKED') DEFAULT 'PENDING',
    FOREIGN KEY (sprint_id) REFERENCES sprints(sprint_id)
);

-- ENGINEER ASSIGNMENTS
CREATE TABLE engineer_assignments (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    module_id INT,
    engineer_id INT,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (module_id) REFERENCES modules(module_id),
    FOREIGN KEY (engineer_id) REFERENCES users(user_id)
);

-- INTERNAL NOTIFICATIONS
CREATE TABLE notifications_internal (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AUDIT LOGS
CREATE TABLE audit_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(255),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
