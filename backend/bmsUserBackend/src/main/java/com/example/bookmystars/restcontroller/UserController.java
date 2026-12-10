package com.example.bookmystars.restcontroller;

import com.example.bookmystars.dto.ChangePasswordRequest;
import com.example.bookmystars.dto.UserResponse;
import com.example.bookmystars.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "Current authenticated user account details and settings")
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user account information")
    public ResponseEntity<UserResponse> getCurrentUser(
            Authentication authentication) {
        return ResponseEntity.ok(userService.getCurrentUser(authentication.getName()));
    }

    @PutMapping("/me")
    @Operation(summary = "Update account identity & contact details for current user")
    public ResponseEntity<UserResponse> updateCurrentUser(
            Authentication authentication,
            @RequestBody Map<String, Object> updates) {
        return ResponseEntity.ok(userService.updateAccountDetails(authentication.getName(), updates));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Verify current password and update password for current user")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }
}
