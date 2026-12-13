package com.gobusai.busservice.service;

import com.gobusai.busservice.entity.Bus;
import com.gobusai.busservice.entity.BusStatus;
import com.gobusai.busservice.exception.DuplicateResourceException;
import com.gobusai.busservice.exception.ResourceNotFoundException;
import com.gobusai.busservice.repository.BusRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class BusService {

    private final BusRepository busRepository;

    public BusService(BusRepository busRepository) {
        this.busRepository = busRepository;
    }

    public Bus createBus(Bus bus) {
        if (busRepository.existsByBusNumberIgnoreCase(bus.getBusNumber())) {
            throw new DuplicateResourceException(
                    "Bus with number " + bus.getBusNumber() + " already exists");
        }
        bus.setId(null);
        return busRepository.save(bus);
    }

    public List<Bus> getBuses(String status, String type, Boolean available, Long routeId) {
        BusStatus parsedStatus = (status == null || status.isBlank()) ? null : parseStatus(status);

        return busRepository.findAll().stream()
                .filter(b -> parsedStatus == null || b.getStatus() == parsedStatus)
                .filter(b -> type == null || type.isBlank() || b.getBusType().equalsIgnoreCase(type))
                .filter(b -> available == null || b.getAvailable().equals(available))
                .filter(b -> routeId == null || routeId.equals(b.getRouteId()))
                .toList();
    }

    public Bus getBusById(Long id) {
        return busRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bus not found with id " + id));
    }

    public Bus updateBus(Long id, Bus updated) {
        Bus existing = getBusById(id);

        if (!existing.getBusNumber().equalsIgnoreCase(updated.getBusNumber())
                && busRepository.existsByBusNumberIgnoreCase(updated.getBusNumber())) {
            throw new DuplicateResourceException(
                    "Bus with number " + updated.getBusNumber() + " already exists");
        }

        existing.setBusNumber(updated.getBusNumber());
        existing.setBusType(updated.getBusType());
        existing.setTotalCapacity(updated.getTotalCapacity());
        existing.setStatus(updated.getStatus());
        existing.setAvailable(updated.getAvailable() == null ? existing.getAvailable() : updated.getAvailable());
        existing.setRouteId(updated.getRouteId());
        return busRepository.save(existing);
    }

    public Bus updateStatus(Long id, String status) {
        Bus bus = getBusById(id);
        bus.setStatus(parseStatus(status));
        return busRepository.save(bus);
    }

    public Bus updateAvailability(Long id, boolean available) {
        Bus bus = getBusById(id);
        bus.setAvailable(available);
        return busRepository.save(bus);
    }

    public Bus assignRoute(Long id, Long routeId) {
        Bus bus = getBusById(id);
        bus.setRouteId(routeId);
        return busRepository.save(bus);
    }

    public void deleteBus(Long id) {
        Bus bus = getBusById(id);
        busRepository.delete(bus);
    }

    private BusStatus parseStatus(String status) {
        try {
            return BusStatus.valueOf(status.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException(
                    "Invalid status '" + status + "'. Allowed values: ACTIVE, MAINTENANCE, INACTIVE");
        }
    }
}