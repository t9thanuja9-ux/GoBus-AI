package com.gobusai.bookingservice.dto;

import java.time.LocalDate;

public record SeatAvailabilityResponse(
        Long routeId,
        String busNumber,
        LocalDate travelDate,
        int totalCapacity,
        int bookedSeats,
        int availableSeats
) {}
