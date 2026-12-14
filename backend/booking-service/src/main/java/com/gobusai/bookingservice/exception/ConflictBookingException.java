package com.gobusai.bookingservice.exception;

public class ConflictBookingException extends RuntimeException {
    public ConflictBookingException(String message) {
        super(message);
    }
}
