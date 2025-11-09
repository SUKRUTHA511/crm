-- PostgreSQL Database Setup for CRM Project
-- Run this script in your PostgreSQL database

-- Create database (run this as superuser)
-- CREATE DATABASE crm;

-- Connect to the crm database and run the following:

-- Users table (approved users)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role TEXT DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pending users table (signup requests)
CREATE TABLE IF NOT EXISTS pending_users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Companies table
CREATE TABLE IF NOT EXISTS companies (
    id SERIAL PRIMARY KEY,
    name TEXT,
    industry TEXT,
    contact TEXT,
    esg_score NUMERIC,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Contacts table
CREATE TABLE IF NOT EXISTS contacts (
    id SERIAL PRIMARY KEY,
    name TEXT,
    email TEXT,
    phone TEXT,
    company TEXT,
    role TEXT,
    designation TEXT,
    linkedin TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Leads table
CREATE TABLE IF NOT EXISTS leads (
    id SERIAL PRIMARY KEY,
    name TEXT,
    company TEXT,
    status TEXT,
    owner TEXT,
    contact TEXT,
    value NUMERIC,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Activities table
CREATE TABLE IF NOT EXISTS activities (
    id SERIAL PRIMARY KEY,
    type TEXT,
    title TEXT NOT NULL,
    notes TEXT NOT NULL,
    outcome TEXT,
    timestamp TIMESTAMP
);

-- Reminders table
CREATE TABLE IF NOT EXISTS reminders (
    id SERIAL PRIMARY KEY,
    task TEXT NOT NULL,
    due TEXT,
    done BOOLEAN DEFAULT false
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    type TEXT,
    title TEXT,
    message TEXT,
    timestamp TIMESTAMP,
    read BOOLEAN DEFAULT false
);

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
    id SERIAL PRIMARY KEY,
    filename TEXT,
    originalname TEXT,
    company TEXT,
    year INTEGER,
    metrics TEXT,
    summary TEXT,
    esg_score NUMERIC,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Compliances table
CREATE TABLE IF NOT EXISTS compliances (
    id SERIAL PRIMARY KEY,
    name TEXT,
    status TEXT,
    due_date DATE,
    notes TEXT,
    attachments TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Analytics table
CREATE TABLE IF NOT EXISTS analytics (
    id SERIAL PRIMARY KEY,
    metric TEXT,
    value NUMERIC,
    period TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default admin user (password: admin123)
INSERT INTO users (name, email, password, role) 
VALUES ('Administrator', 'admin@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin')
ON CONFLICT (email) DO NOTHING;

-- Sample data
INSERT INTO companies (name, industry, contact, esg_score) VALUES
('TechCorp Inc', 'Technology', 'John Doe', 85.5),
('GreenEnergy Ltd', 'Renewable Energy', 'Jane Smith', 92.0),
('Manufacturing Co', 'Manufacturing', 'Bob Johnson', 78.3)
ON CONFLICT DO NOTHING;

INSERT INTO leads (name, company, status, owner, contact, value, notes) VALUES
('Alice Johnson', 'TechCorp Inc', 'qualified', 'sales@company.com', 'alice@techcorp.com', 50000, 'Interested in our enterprise solution'),
('Bob Smith', 'GreenEnergy Ltd', 'lead', 'sales@company.com', 'bob@greenenergy.com', 75000, 'Looking for sustainability consulting'),
('Carol Davis', 'Manufacturing Co', 'opportunity', 'sales@company.com', 'carol@manufacturing.com', 100000, 'Needs compliance management system')
ON CONFLICT DO NOTHING;