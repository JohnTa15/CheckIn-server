-- Copyright (c) 2026 John Tarnaras

CREATE DATABASE IF NOT EXISTS guest_db;
USE guest_db;

CREATE TABLE IF NOT EXISTS guests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    checkin_date DATE NOT NULL,
    checkin_time TIME NOT NULL,
    checkout_time TIME NULL,
    status VARCHAR(20) DEFAULT 'unknown',
    signature_data TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
