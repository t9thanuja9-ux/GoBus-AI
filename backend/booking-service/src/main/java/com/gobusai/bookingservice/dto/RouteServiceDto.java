package com.gobusai.bookingservice.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.math.BigDecimal;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RouteServiceDto(
        Long id,
        String routeId,
        String startPoint,
        String destination,
        Double distance,
        String duration,
        BigDecimal fare
) {
    public String formattedSummary() {
        if (startPoint != null && destination != null) {
            return startPoint + " - " + destination;
        }
        return "Route #" + id;
    }
}
