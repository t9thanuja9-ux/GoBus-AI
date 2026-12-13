package com.gobus.userservice.controller;

import com.gobus.userservice.dto.*;
import com.gobus.userservice.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getProfile(@RequestHeader("Authorization") String auth) {
        return ResponseEntity.ok(userService.getProfile(auth));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateProfile(@RequestHeader("Authorization") String auth,
                                                      @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(userService.updateProfile(auth, request));
    }

    @PutMapping("/me/password")
    public ResponseEntity<MessageResponse> changePassword(@RequestHeader("Authorization") String auth,
                                                         @Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(auth, request);
        return ResponseEntity.ok(new MessageResponse("Password changed successfully"));
    }
}
