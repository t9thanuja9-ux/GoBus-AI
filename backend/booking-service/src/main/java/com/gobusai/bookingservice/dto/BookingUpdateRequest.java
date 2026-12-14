package com.gobusai.bookingservice.dto;

import com.gobusai.bookingservice.entity.BookingStatus;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record BookingUpdateRequest(
        @Size(max = 120, message = "Passenger name must not exceed 120 characters")
        String passengerName,

        @Email(message = "Passenger email must be valid")
        @Size(max = 120, message = "Passenger email must not exceed 120 characters")
        String passengerEmail,

        @Size(max = 30, message = "Passenger phone must not exceed 30 characters")
        String passengerPhone,

        @FutureOrPresent(message = "Travel date cannot be in the past")
        LocalDate travelDate,

        @Size(max = 30, message = "Departure time must not exceed 30 characters")
        String departureTime,

        @Min(value = 1, message = "At least 1 seat must be booked")
        @Max(value = 15, message = "Cannot book more than 15 seats in a single booking")
        Integer seatCount,

        @Size(max = 120, message = "Seat numbers must not exceed 120 characters")
        String seatNumbers,

        BookingStatus status
) {}
