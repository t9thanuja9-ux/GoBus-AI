CREATE DATABASE IF NOT EXISTS gobus_user_db;

USE gobus_user_db;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(15),
    password VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL,
    active BIT(1) NOT NULL,
    token VARCHAR(64),
    created_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email),
    UNIQUE KEY uk_users_token (token)
);
