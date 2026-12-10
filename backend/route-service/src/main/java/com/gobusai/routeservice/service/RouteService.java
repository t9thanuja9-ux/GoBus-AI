package com.gobusai.routeservice.service;

import com.gobusai.routeservice.entity.Route;
import com.gobusai.routeservice.repository.RouteRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RouteService {

    private final RouteRepository routeRepository;

    public RouteService(RouteRepository routeRepository) {
        this.routeRepository = routeRepository;
    }

    // Add a new route
    public Route addRoute(Route route) {
        if (routeRepository.findByRouteId(route.getRouteId()).isPresent()) {
            throw new RuntimeException("Route ID already exists!");
        }

        if (route.getStartPoint().equalsIgnoreCase(route.getDestination())) {
            throw new RuntimeException("Starting point and destination cannot be the same!");
        }

        return routeRepository.save(route);
    }

    // Get all routes
    public List<Route> getAllRoutes() {
        return routeRepository.findAll();
    }

    // Get route by database ID
    public Route getRouteById(Long id) {
        return routeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Route not found!"));
    }

    // Update route
    public Route updateRoute(Long id, Route updatedRoute) {
        Route existingRoute = getRouteById(id);

        existingRoute.setRouteId(updatedRoute.getRouteId());
        existingRoute.setStartPoint(updatedRoute.getStartPoint());
        existingRoute.setDestination(updatedRoute.getDestination());
        existingRoute.setDistance(updatedRoute.getDistance());
        existingRoute.setDuration(updatedRoute.getDuration());
        existingRoute.setFare(updatedRoute.getFare());

        return routeRepository.save(existingRoute);
    }

    // Delete route
    public void deleteRoute(Long id) {
        Route existingRoute = getRouteById(id);
        routeRepository.delete(existingRoute);
    }

    // Search routes
    public List<Route> searchRoutes(String startPoint, String destination) {
        return routeRepository.findByStartPointIgnoreCaseAndDestinationIgnoreCase(
                startPoint, destination);
    }
}