package com.gobusai.bookingservice.service;

import com.gobusai.bookingservice.dto.*;
import com.gobusai.bookingservice.entity.Booking;
import com.gobusai.bookingservice.entity.BookingStatus;
import com.gobusai.bookingservice.exception.*;
import com.gobusai.bookingservice.repository.BookingRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class BookingService {

    private final BookingRepository bookingRepository;
    private final RestClient routeServiceClient;
    private final RestClient busServiceClient;
    private final int defaultBusCapacity;
    private final BigDecimal defaultSeatFare;

    public BookingService(
            BookingRepository bookingRepository,
            @Value("${gobus.route-service.base-url:http://localhost:8082}") String routeServiceUrl,
            @Value("${gobus.bus-service.base-url:http://localhost:8083}") String busServiceUrl,
            @Value("${gobus.booking.default-bus-capacity:45}") int defaultBusCapacity,
            @Value("${gobus.booking.default-seat-fare:1500.00}") BigDecimal defaultSeatFare
    ) {
        this.bookingRepository = bookingRepository;
        this.routeServiceClient = RestClient.builder().baseUrl(routeServiceUrl).build();
        this.busServiceClient = RestClient.builder().baseUrl(busServiceUrl).build();
        this.defaultBusCapacity = defaultBusCapacity;
        this.defaultSeatFare = defaultSeatFare;
    }

    public BookingResponse createBooking(BookingRequest request) {
        RouteServiceDto route = fetchAndValidateRoute(request.routeId());

        String normalizedBusNumber = request.busNumber().trim().toUpperCase();
        int capacity = resolveBusCapacity(request.busId(), request.routeId(), normalizedBusNumber);

        String normalizedEmail = request.passengerEmail().trim();

        if (bookingRepository.existsDuplicatePassengerTrip(
                request.routeId(),
                normalizedBusNumber,
                request.travelDate(),
                normalizedEmail,
                BookingStatus.CANCELLED,
                null
        )) {
            throw new ConflictBookingException(
                    "An active booking already exists for " + normalizedEmail + " on this bus, route, and travel date."
            );
        }

        validateSeatAvailability(
                request.routeId(),
                normalizedBusNumber,
                request.travelDate(),
                request.seatCount(),
                capacity,
                null
        );

        BigDecimal unitFare = (route.fare() != null && route.fare().compareTo(BigDecimal.ZERO) > 0)
                ? route.fare()
                : defaultSeatFare;
        BigDecimal totalFare = unitFare.multiply(BigDecimal.valueOf(request.seatCount()));

        Booking booking = new Booking();
        booking.setBookingReference(generateUniqueReference(request.travelDate()));
        booking.setRouteId(route.id());
        booking.setRouteCode(route.routeId());
        booking.setRouteSummary(route.formattedSummary());
        booking.setBusId(request.busId());
        booking.setBusNumber(normalizedBusNumber);
        booking.setPassengerName(request.passengerName().trim());
        booking.setPassengerEmail(normalizedEmail);
        booking.setPassengerPhone(request.passengerPhone() != null ? request.passengerPhone().trim() : null);
        booking.setTravelDate(request.travelDate());
        booking.setDepartureTime(request.departureTime() != null && !request.departureTime().isBlank()
                ? request.departureTime().trim()
                : "08:00 AM");
        booking.setSeatCount(request.seatCount());
        booking.setSeatNumbers(request.seatNumbers() != null && !request.seatNumbers().isBlank()
                ? request.seatNumbers().trim()
                : "AUTO-" + request.seatCount() + "-SEATS");
        booking.setUnitFare(unitFare);
        booking.setTotalFare(totalFare);
        booking.setStatus(BookingStatus.CONFIRMED);

        return BookingResponse.fromEntity(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long id) {
        return BookingResponse.fromEntity(findBookingOrThrow(id));
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingByReference(String reference) {
        Booking booking = bookingRepository.findByBookingReference(reference.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with reference: " + reference));
        return BookingResponse.fromEntity(booking);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getBookingHistory(String email) {
        List<Booking> bookings = (email != null && !email.isBlank())
                ? bookingRepository.findByPassengerEmailIgnoreCaseOrderByCreatedAtDesc(email.trim())
                : bookingRepository.findAllByOrderByCreatedAtDesc();
        return bookings.stream().map(BookingResponse::fromEntity).toList();
    }

    @Transactional(readOnly = true)
    public SeatAvailabilityResponse checkSeatAvailability(
            Long routeId, String busNumber, LocalDate travelDate, Long busId
    ) {
        String normalizedBus = busNumber.trim().toUpperCase();
        int capacity = resolveBusCapacity(busId, routeId, normalizedBus);
        Integer booked = bookingRepository.sumBookedSeatsForTrip(
                routeId, normalizedBus, travelDate, BookingStatus.CANCELLED, null
        );
        int bookedSeats = booked != null ? booked : 0;
        int remaining = Math.max(capacity - bookedSeats, 0);
        return new SeatAvailabilityResponse(routeId, normalizedBus, travelDate, capacity, bookedSeats, remaining);
    }

    public BookingResponse updateBooking(Long id, BookingUpdateRequest request) {
        Booking booking = findBookingOrThrow(id);

        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.COMPLETED) {
            throw new InvalidBookingException(
                    "Cannot update a booking that is already " + booking.getStatus() + "."
            );
        }

        LocalDate nextDate = request.travelDate() != null ? request.travelDate() : booking.getTravelDate();
        int nextSeats = request.seatCount() != null ? request.seatCount() : booking.getSeatCount();
        String nextEmail = (request.passengerEmail() != null && !request.passengerEmail().isBlank())
                ? request.passengerEmail().trim()
                : booking.getPassengerEmail();

        if (bookingRepository.existsDuplicatePassengerTrip(
                booking.getRouteId(),
                booking.getBusNumber(),
                nextDate,
                nextEmail,
                BookingStatus.CANCELLED,
                booking.getId()
        )) {
            throw new ConflictBookingException(
                    "Another active booking already exists for " + nextEmail + " on this bus, route, and date."
            );
        }

        int capacity = resolveBusCapacity(booking.getBusId(), booking.getRouteId(), booking.getBusNumber());
        validateSeatAvailability(
                booking.getRouteId(),
                booking.getBusNumber(),
                nextDate,
                nextSeats,
                capacity,
                booking.getId()
        );

        if (request.passengerName() != null && !request.passengerName().isBlank()) {
            booking.setPassengerName(request.passengerName().trim());
        }
        booking.setPassengerEmail(nextEmail);
        if (request.passengerPhone() != null) {
            booking.setPassengerPhone(request.passengerPhone().trim());
        }
        booking.setTravelDate(nextDate);
        if (request.departureTime() != null && !request.departureTime().isBlank()) {
            booking.setDepartureTime(request.departureTime().trim());
        }
        booking.setSeatCount(nextSeats);
        if (request.seatNumbers() != null && !request.seatNumbers().isBlank()) {
            booking.setSeatNumbers(request.seatNumbers().trim());
        }
        if (request.status() != null) {
            validateStatusTransition(booking.getStatus(), request.status());
            booking.setStatus(request.status());
        }

        booking.setTotalFare(booking.getUnitFare().multiply(BigDecimal.valueOf(nextSeats)));
        return BookingResponse.fromEntity(bookingRepository.save(booking));
    }

    public BookingResponse updateStatus(Long id, BookingStatus targetStatus) {
        if (targetStatus == null) {
            throw new InvalidBookingException("Target booking status is required.");
        }
        Booking booking = findBookingOrThrow(id);
        validateStatusTransition(booking.getStatus(), targetStatus);
        booking.setStatus(targetStatus);
        return BookingResponse.fromEntity(bookingRepository.save(booking));
    }

    public BookingResponse cancelBooking(Long id) {
        return updateStatus(id, BookingStatus.CANCELLED);
    }

    private void validateSeatAvailability(
            Long routeId,
            String busNumber,
            LocalDate travelDate,
            int requestedSeats,
            int capacity,
            Long excludeBookingId
    ) {
        Integer booked = bookingRepository.sumBookedSeatsForTrip(
                routeId,
                busNumber,
                travelDate,
                BookingStatus.CANCELLED,
                excludeBookingId
        );
        int alreadyBooked = booked != null ? booked : 0;
        int remaining = capacity - alreadyBooked;
        if (requestedSeats > remaining) {
            throw new ConflictBookingException(
                    "Only " + Math.max(remaining, 0) + " seats remaining on bus " + busNumber + " for " + travelDate + "."
            );
        }
    }

    private void validateStatusTransition(BookingStatus current, BookingStatus next) {
        if (current == next) {
            return;
        }
        if (current == BookingStatus.CANCELLED || current == BookingStatus.COMPLETED) {
            throw new InvalidBookingException("Cannot change status from " + current + " to " + next + ".");
        }
    }

    private RouteServiceDto fetchAndValidateRoute(Long routeId) {
        try {
            RouteServiceDto route = routeServiceClient.get()
                    .uri("/api/routes/{id}", routeId)
                    .retrieve()
                    .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> {
                        throw new InvalidBookingException("Selected route ID " + routeId + " does not exist in Route Service.");
                    })
                    .body(RouteServiceDto.class);

            if (route == null || route.id() == null) {
                throw new InvalidBookingException("Invalid route data returned for route ID " + routeId);
            }
            return route;
        } catch (InvalidBookingException ex) {
            throw ex;
        } catch (RestClientException ex) {
            throw new InvalidBookingException(
                    "Route Service (http://localhost:8082/api/routes) is unreachable. Start route-service before creating bookings."
            );
        }
    }

    private int resolveBusCapacity(Long busId, Long routeId, String busNumber) {
        if (busId == null) {
            return defaultBusCapacity;
        }
        try {
            BusServiceDto bus = busServiceClient.get()
                    .uri("/api/buses/{id}", busId)
                    .retrieve()
                    .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> {
                        throw new InvalidBookingException("Selected bus ID " + busId + " does not exist in Bus Service.");
                    })
                    .body(BusServiceDto.class);

            if (bus == null) {
                return defaultBusCapacity;
            }
            if (Boolean.FALSE.equals(bus.available()) || (bus.status() != null && !"ACTIVE".equalsIgnoreCase(bus.status()))) {
                throw new InvalidBookingException("Bus " + bus.busNumber() + " is not currently available for booking.");
            }
            if (bus.routeId() != null && !bus.routeId().equals(routeId)) {
                throw new InvalidBookingException(
                        "Bus " + bus.busNumber() + " is assigned to route ID " + bus.routeId() + ", not route ID " + routeId + "."
                );
            }
            return (bus.totalCapacity() != null && bus.totalCapacity() > 0) ? bus.totalCapacity() : defaultBusCapacity;
        } catch (InvalidBookingException ex) {
            throw ex;
        } catch (RestClientException ex) {
            // Bus service is optional when offline; fall back to default capacity
            return defaultBusCapacity;
        }
    }

    private String generateUniqueReference(LocalDate travelDate) {
        String datePart = travelDate.format(DateTimeFormatter.BASIC_ISO_DATE);
        for (int i = 0; i < 10; i++) {
            String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            String candidate = "GB-" + datePart + "-" + suffix;
            if (!bookingRepository.existsByBookingReference(candidate)) {
                return candidate;
            }
        }
        throw new ConflictBookingException("Could not generate a unique booking reference. Please try again.");
    }

    private Booking findBookingOrThrow(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with ID: " + id));
    }
}
