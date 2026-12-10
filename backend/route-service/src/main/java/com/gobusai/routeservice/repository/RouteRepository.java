package com.gobusai.routeservice.repository;

import com.gobusai.routeservice.entity.Route;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface RouteRepository extends JpaRepository<Route, Long> {

    Optional<Route> findByRouteId(String routeId);

    List<Route> findByStartPointIgnoreCaseAndDestinationIgnoreCase(
            String startPoint, String destination);

}