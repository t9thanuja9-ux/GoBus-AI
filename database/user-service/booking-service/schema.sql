CREATE DATABASE IF NOT EXISTS gobus_booking_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE gobus_booking_db;

CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_reference VARCHAR(32) NOT NULL UNIQUE,
    route_id BIGINT NOT NULL,
    route_code VARCHAR(50),
    route_summary VARCHAR(200),
    bus_id BIGINT,
    bus_number VARCHAR(30) NOT NULL,
    passenger_name VARCHAR(120) NOT NULL,
    passenger_email VARCHAR(120) NOT NULL,
    passenger_phone VARCHAR(30),
    travel_date DATE NOT NULL,
    departure_time VARCHAR(30),
    seat_count INT NOT NULL,
    seat_numbers VARCHAR(120),
    unit_fare DECIMAL(10, 2) NOT NULL,
    total_fare DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED',
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);
