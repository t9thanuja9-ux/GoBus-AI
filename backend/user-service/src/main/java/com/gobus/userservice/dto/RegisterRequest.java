package com.gobus.userservice.dto;

import jakarta.validation.constraints.*;

public record RegisterRequest(

        @NotBlank(message = "Full name is required")
        @Size(min = 3, max = 100, message = "Full name must be 3-100 characters")
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Email is not valid")
        String email,

        @NotBlank(message = "Phone is required")
        @Pattern(
                regexp = "^(\\+94|0)7\\d{8}$",
                message = "Phone must be like 0771234567 or +94771234567"
        )
        String phone,

        @NotBlank(message = "Password is required")
        @Pattern(
                regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,50}$",
                message = "Password must be 8+ characters with letters and numbers"
        )
        String password,

        String role,

        String adminCode
) {}