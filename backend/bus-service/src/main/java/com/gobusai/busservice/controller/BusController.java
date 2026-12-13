package com.gobusai.busservice.controller;

import com.gobusai.busservice.entity.Bus;
import com.gobusai.busservice.service.BusService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/buses")
@CrossOrigin(origins = "*")
public class BusController {

    private final BusService busService;

    public BusController(BusService busService) {
        this.busService = busService;
    }

    @PostMapping
    public ResponseEntity<Bus> createBus(@Valid @RequestBody Bus bus) {
        return ResponseEntity.status(HttpStatus.CREATED).body(busService.createBus(bus));
    }

    @GetMapping
    public ResponseEntity<List<Bus>> getBuses(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Boolean available,
            @RequestParam(required = false) Long routeId) {
        return ResponseEntity.ok(busService.getBuses(status, type, available, routeId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Bus> getBusById(@PathVariable Long id) {
        return ResponseEntity.ok(busService.getBusById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Bus> updateBus(@PathVariable Long id, @Valid @RequestBody Bus bus) {
        return ResponseEntity.ok(busService.updateBus(id, bus));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Bus> updateStatus(@PathVariable Long id, @RequestParam String value) {
        return ResponseEntity.ok(busService.updateStatus(id, value));
    }

    @PatchMapping("/{id}/availability")
    public ResponseEntity<Bus> updateAvailability(@PathVariable Long id, @RequestParam boolean value) {
        return ResponseEntity.ok(busService.updateAvailability(id, value));
    }

    @PatchMapping("/{id}/route")
    public ResponseEntity<Bus> assignRoute(@PathVariable Long id, @RequestParam Long routeId) {
        return ResponseEntity.ok(busService.assignRoute(id, routeId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBus(@PathVariable Long id) {
        busService.deleteBus(id);
        return ResponseEntity.noContent().build();
    }
}