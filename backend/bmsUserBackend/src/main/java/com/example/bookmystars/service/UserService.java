package com.example.bookmystars.service;

import com.example.bookmystars.dto.ChangePasswordRequest;
import com.example.bookmystars.dto.UserResponse;
import com.example.bookmystars.model.Gender;
import com.example.bookmystars.model.User;
import com.example.bookmystars.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return mapToResponse(user);
    }

    public UserResponse updateAccountDetails(String email, Map<String, Object> updates) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (updates != null) {
            if (updates.get("fullName") instanceof String fullName && !fullName.trim().isEmpty()) {
                user.setFullName(fullName.trim());
            }
            if (updates.get("stageName") instanceof String stageName) {
                user.setStageName(stageName.trim());
            }
            if (updates.get("mobileNumber") instanceof String mobile) {
                user.setMobileNumber(mobile.trim());
            }
            if (updates.get("location") instanceof String location) {
                user.setLocation(location.trim());
            }
            if (updates.get("gender") instanceof String genderStr && !genderStr.isBlank()) {
                try {
                    user.setGender(Gender.valueOf(genderStr.trim().toUpperCase(java.util.Locale.ROOT)));
                } catch (IllegalArgumentException ignored) {
                    // ignore invalid gender enum string
                }
            }
        }

        User saved = userRepository.save(user);
        return mapToResponse(saved);
    }

    public void changePassword(String email, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (request == null || request.getCurrentPassword() == null || request.getNewPassword() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current and new password are required.");
        }

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }

        String nextPwd = request.getNewPassword();
        if (nextPwd.length() < 8
                || !nextPwd.matches(".*[A-Z].*")
                || !nextPwd.matches(".*\\d.*")
                || !nextPwd.matches(".*[!@#$%^&*(),.?\":{}|<>_].*")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must be at least 8 characters with 1 uppercase letter, 1 number, and 1 special character."
            );
        }

        if (passwordEncoder.matches(nextPwd, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must be different from your current password.");
        }

        user.setPassword(passwordEncoder.encode(nextPwd));
        userRepository.save(user);
    }

    private UserResponse mapToResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .accountType(user.getAccountType())
                .fullName(user.getFullName())
                .stageName(user.getStageName())
                .email(user.getEmail())
                .mobileNumber(user.getMobileNumber())
                .dateOfBirth(user.getDateOfBirth())
                .gender(user.getGender())
                .location(user.getLocation())
                .profileTypes(user.getProfileTypes())
                .referralSource(user.getReferralSource())
                .termsAccepted(user.getTermsAccepted())
                .build();
    }
}