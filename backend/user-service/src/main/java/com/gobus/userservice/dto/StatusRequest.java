package com.gobus.userservice.dto;

import jakarta.validation.constraints.NotNull;

public record StatusRequest(
        @NotNull(message = "Active value is required")
        Boolean active
) {}
