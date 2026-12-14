package com.gobusai.bookingservice.repository;

import com.gobusai.bookingservice.entity.Booking;
import com.gobusai.bookingservice.entity.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByBookingReference(String bookingReference);

    boolean existsByBookingReference(String bookingReference);

    List<Booking> findAllByOrderByCreatedAtDesc();

    List<Booking> findByPassengerEmailIgnoreCaseOrderByCreatedAtDesc(String passengerEmail);

    @Query("""
            SELECT COALESCE(SUM(b.seatCount), 0)
            FROM Booking b
            WHERE b.routeId = :routeId
              AND LOWER(b.busNumber) = LOWER(:busNumber)
              AND b.travelDate = :travelDate
              AND b.status <> :excludedStatus
              AND (:excludeBookingId IS NULL OR b.id <> :excludeBookingId)
            """)
    Integer sumBookedSeatsForTrip(
            @Param("routeId") Long routeId,
            @Param("busNumber") String busNumber,
            @Param("travelDate") LocalDate travelDate,
            @Param("excludedStatus") BookingStatus excludedStatus,
            @Param("excludeBookingId") Long excludeBookingId
    );

    @Query("""
            SELECT COUNT(b) > 0
            FROM Booking b
            WHERE b.routeId = :routeId
              AND LOWER(b.busNumber) = LOWER(:busNumber)
              AND b.travelDate = :travelDate
              AND LOWER(b.passengerEmail) = LOWER(:passengerEmail)
              AND b.status <> :excludedStatus
              AND (:excludeBookingId IS NULL OR b.id <> :excludeBookingId)
            """)
    boolean existsDuplicatePassengerTrip(
            @Param("routeId") Long routeId,
            @Param("busNumber") String busNumber,
            @Param("travelDate") LocalDate travelDate,
            @Param("passengerEmail") String passengerEmail,
            @Param("excludedStatus") BookingStatus excludedStatus,
            @Param("excludeBookingId") Long excludeBookingId
    );
}
