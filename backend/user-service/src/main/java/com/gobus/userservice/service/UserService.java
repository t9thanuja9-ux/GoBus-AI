package com.gobus.userservice.service;

import com.gobus.userservice.dto.*;
import com.gobus.userservice.entity.User;
import com.gobus.userservice.exception.ApiException;
import com.gobus.userservice.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final SecureRandom random = new SecureRandom();

    @Value("${app.admin-registration-code:}")
    private String adminRegistrationCode;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // REGISTER USER OR ADMIN
    public UserResponse register(RegisterRequest request) {

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        String requestedRole = request.role() == null
                ? "USER"
                : request.role().trim().toUpperCase(Locale.ROOT);

        if (!requestedRole.equals("USER") && !requestedRole.equals("ADMIN")) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid registration role"
            );
        }

        // Verify Admin Secret Code
        if (requestedRole.equals("ADMIN")) {

            if (adminRegistrationCode == null ||
                    adminRegistrationCode.isBlank() ||
                    request.adminCode() == null ||
                    !adminRegistrationCode.equals(request.adminCode().trim())) {

                throw new ApiException(
                        HttpStatus.FORBIDDEN,
                        "Invalid Admin Registration Code"
                );
            }
        }

        User user = new User();

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(request.phone().trim());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(requestedRole);

        return UserResponse.from(userRepository.save(user));
    }

    // LOGIN
    public LoginResponse login(LoginRequest request) {

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"
                ));

        if (!passwordEncoder.matches(
                request.password(),
                user.getPassword()
        )) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        if (!user.isActive()) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Your account is disabled"
            );
        }

        byte[] bytes = new byte[32];
        random.nextBytes(bytes);

        user.setToken(HexFormat.of().formatHex(bytes));

        userRepository.save(user);

        return new LoginResponse(
                user.getToken(),
                UserResponse.from(user)
        );
    }

    // LOGOUT
    public void logout(String authHeader) {

        User user = getUserByToken(authHeader);

        user.setToken(null);

        userRepository.save(user);
    }

    // GET USER BY TOKEN
    public User getUserByToken(String authHeader) {

        if (authHeader == null ||
                !authHeader.startsWith("Bearer ")) {

            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in first"
            );
        }

        String token = authHeader.substring(7).trim();

        User user = userRepository.findByToken(token)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Session expired, please log in again"
                ));

        if (!user.isActive()) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Your account is disabled"
            );
        }

        return user;
    }

    // ADMIN AUTHORIZATION
    public User getAdminByToken(String authHeader) {

        User user = getUserByToken(authHeader);

        if (!"ADMIN".equals(user.getRole())) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Admin access only"
            );
        }

        return user;
    }

    // GET PROFILE
    public UserResponse getProfile(String authHeader) {

        return UserResponse.from(getUserByToken(authHeader));
    }

    // UPDATE PROFILE
    public UserResponse updateProfile(
            String authHeader,
            UpdateProfileRequest request
    ) {

        User user = getUserByToken(authHeader);

        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone().trim());

        return UserResponse.from(userRepository.save(user));
    }

    // CHANGE PASSWORD
    public void changePassword(
            String authHeader,
            ChangePasswordRequest request
    ) {

        User user = getUserByToken(authHeader);

        if (!passwordEncoder.matches(
                request.currentPassword(),
                user.getPassword()
        )) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Current password is wrong"
            );
        }

        if (request.currentPassword().equals(request.newPassword())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "New password must be different"
            );
        }

        user.setPassword(
                passwordEncoder.encode(request.newPassword())
        );

        userRepository.save(user);
    }

    // GET ALL USERS
    public List<UserResponse> getAllUsers(String authHeader) {

        getAdminByToken(authHeader);

        return userRepository.findAll()
                .stream()
                .map(UserResponse::from)
                .toList();
    }

    // GET USER BY ID
    public UserResponse getUserById(
            String authHeader,
            Long id
    ) {

        getAdminByToken(authHeader);

        return UserResponse.from(findUser(id));
    }

    // CHANGE USER STATUS
    public UserResponse changeStatus(
            String authHeader,
            Long id,
            boolean active
    ) {

        User admin = getAdminByToken(authHeader);

        if (admin.getId().equals(id)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot change your own status"
            );
        }

        User user = findUser(id);

        user.setActive(active);

        if (!active) {
            user.setToken(null);
        }

        return UserResponse.from(userRepository.save(user));
    }

    // DELETE USER
    public void deleteUser(String authHeader, Long id) {

        User admin = getAdminByToken(authHeader);

        if (admin.getId().equals(id)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot delete your own account"
            );
        }

        userRepository.delete(findUser(id));
    }

    // FIND USER
    private User findUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }
}