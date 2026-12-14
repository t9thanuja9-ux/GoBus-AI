package com.gobusai.bookingservice.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record BookingRequest(
        @NotNull(message = "Route ID is required")
        Long routeId,

        Long busId,

        @NotBlank(message = "Bus number is required")
        @Size(max = 30, message = "Bus number must not exceed 30 characters")
        String busNumber,

        @NotBlank(message = "Passenger name is required")
        @Size(max = 120, message = "Passenger name must not exceed 120 characters")
        String passengerName,

        @NotBlank(message = "Passenger email is required")
        @Email(message = "Passenger email must be valid")
        @Size(max = 120, message = "Passenger email must not exceed 120 characters")
        String passengerEmail,

        @Size(max = 30, message = "Passenger phone must not exceed 30 characters")
        String passengerPhone,

        @NotNull(message = "Travel date is required")
        @FutureOrPresent(message = "Travel date cannot be in the past")
        LocalDate travelDate,

        @Size(max = 30, message = "Departure time must not exceed 30 characters")
        String departureTime,

        @NotNull(message = "Seat count is required")
        @Min(value = 1, message = "At least 1 seat must be booked")
        @Max(value = 15, message = "Cannot book more than 15 seats in a single booking")
        Integer seatCount,

        @Size(max = 120, message = "Seat numbers must not exceed 120 characters")
        String seatNumbers
) {}
