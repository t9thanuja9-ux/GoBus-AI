package com.gobusai.routeservice.entity;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.DecimalMin;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "routes")
public class Route {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Route ID is required")
    @Column(nullable = false, unique = true)
    private String routeId;

    @NotBlank(message = "Starting point is required")
    @Column(nullable = false)
    private String startPoint;

    @NotBlank(message = "Destination is required")
    @Column(nullable = false)
    private String destination;

    @Positive(message = "Distance must be greater than zero")
    @Column(nullable = false)
    private double distance;

    @NotBlank(message = "Duration is required")
    @Column(nullable = false)
    private String duration;

    @DecimalMin(value = "0.0", message = "Fare cannot be negative")
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal fare;

    public Route() {
    }

    public Long getId() {
        return id;
    }

    public String getRouteId() {
        return routeId;
    }

    public void setRouteId(String routeId) {
        this.routeId = routeId;
    }

    public String getStartPoint() {
        return startPoint;
    }

    public void setStartPoint(String startPoint) {
        this.startPoint = startPoint;
    }

    public String getDestination() {
        return destination;
    }

    public void setDestination(String destination) {
        this.destination = destination;
    }

    public double getDistance() {
        return distance;
    }

    public void setDistance(double distance) {
        this.distance = distance;
    }

    public String getDuration() {
        return duration;
    }

    public void setDuration(String duration) {
        this.duration = duration;
    }

    public BigDecimal getFare() {
        return fare;
    }

    public void setFare(BigDecimal fare) {
        this.fare = fare;
    }
}