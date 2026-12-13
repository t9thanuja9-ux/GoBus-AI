package com.gobus.userservice.controller;

import com.gobus.userservice.dto.*;
import com.gobus.userservice.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
public class AdminController {

    private final UserService userService;

    public AdminController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAll(@RequestHeader("Authorization") String auth) {
        return ResponseEntity.ok(userService.getAllUsers(auth));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getOne(@RequestHeader("Authorization") String auth,
                                               @PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(auth, id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<UserResponse> changeStatus(@RequestHeader("Authorization") String auth,
                                                     @PathVariable Long id,
                                                     @Valid @RequestBody StatusRequest request) {
        return ResponseEntity.ok(userService.changeStatus(auth, id, request.active()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponse> delete(@RequestHeader("Authorization") String auth,
                                                  @PathVariable Long id) {
        userService.deleteUser(auth, id);
        return ResponseEntity.ok(new MessageResponse("User deleted successfully"));
    }
}
