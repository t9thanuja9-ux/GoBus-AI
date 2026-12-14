package com.gobusai.bookingservice.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record BusServiceDto(
        Long id,
        String busNumber,
        String busType,
        Integer totalCapacity,
        String status,
        Boolean available,
        Long routeId
) {}
