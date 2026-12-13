package com.gobusai.busservice.repository;

import com.gobusai.busservice.entity.Bus;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BusRepository extends JpaRepository<Bus, Long> {

    boolean existsByBusNumberIgnoreCase(String busNumber);
}