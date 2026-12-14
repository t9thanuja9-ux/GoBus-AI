package com.gobusai.bookingservice.dto;

import com.gobusai.bookingservice.entity.Booking;
import com.gobusai.bookingservice.entity.BookingStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record BookingResponse(
        Long id,
        String bookingReference,
        Long routeId,
        String routeCode,
        String routeSummary,
        Long busId,
        String busNumber,
        String passengerName,
        String passengerEmail,
        String passengerPhone,
        LocalDate travelDate,
        String departureTime,
        Integer seatCount,
        String seatNumbers,
        BigDecimal unitFare,
        BigDecimal totalFare,
        BookingStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static BookingResponse fromEntity(Booking b) {
        return new BookingResponse(
                b.getId(),
                b.getBookingReference(),
                b.getRouteId(),
                b.getRouteCode(),
                b.getRouteSummary(),
                b.getBusId(),
                b.getBusNumber(),
                b.getPassengerName(),
                b.getPassengerEmail(),
                b.getPassengerPhone(),
                b.getTravelDate(),
                b.getDepartureTime(),
                b.getSeatCount(),
                b.getSeatNumbers(),
                b.getUnitFare(),
                b.getTotalFare(),
                b.getStatus(),
                b.getCreatedAt(),
                b.getUpdatedAt()
        );
    }
}
