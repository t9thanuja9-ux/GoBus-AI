package com.gobus.userservice.dto;

public record LoginResponse(String token, UserResponse user) {}
