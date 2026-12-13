package com.gobus.userservice.dto;

import jakarta.validation.constraints.*;

public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 3, max = 100, message = "Full name must be 3-100 characters")
        String fullName,

        @NotBlank(message = "Phone is required")
        @Pattern(regexp = "^(\\+94|0)7\\d{8}$", message = "Phone must be like 0771234567 or +94771234567")
        String phone
) {}
