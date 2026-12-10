package com.example.bookmystars.restcontroller;

import com.example.bookmystars.dto.ChangePasswordRequest;
import com.example.bookmystars.dto.SettingsPreferencesRequest;
import com.example.bookmystars.dto.SettingsResponse;
import com.example.bookmystars.service.UserSettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
@Tag(name = "Account Settings", description = "Persistent user preferences, privacy, availability, and security settings")
public class SettingsController {

    private final UserSettingsService userSettingsService;

    @GetMapping
    @Operation(summary = "Get unified account, privacy, availability, and notification/media settings")
    public ResponseEntity<SettingsResponse> getSettings(Authentication authentication) {
        return ResponseEntity.ok(userSettingsService.getSettings(authentication.getName()));
    }

    @PutMapping("/preferences")
    @Operation(summary = "Persist notification, online presence, booking, and media playback preferences in PostgreSQL")
    public ResponseEntity<SettingsResponse> updatePreferences(
            Authentication authentication,
            @RequestBody SettingsPreferencesRequest request) {
        return ResponseEntity.ok(userSettingsService.updatePreferences(authentication.getName(), request));
    }

    @PutMapping("/account")
    @Operation(summary = "Update user account identity and casting profile settings together")
    public ResponseEntity<SettingsResponse> updateAccount(
            Authentication authentication,
            @RequestBody Map<String, Object> updates) {
        return ResponseEntity.ok(userSettingsService.updateAccount(authentication.getName(), updates));
    }

    @PatchMapping("/privacy")
    @Operation(summary = "Toggle profile privacy visibility from Settings")
    public ResponseEntity<SettingsResponse> updatePrivacy(
            Authentication authentication,
            @RequestParam("isPrivate") Boolean isPrivate) {
        return ResponseEntity.ok(userSettingsService.updatePrivacy(authentication.getName(), isPrivate));
    }

    @PatchMapping("/availability")
    @Operation(summary = "Toggle casting availability status from Settings")
    public ResponseEntity<SettingsResponse> updateAvailability(
            Authentication authentication,
            @RequestParam("available") Boolean available) {
        return ResponseEntity.ok(userSettingsService.updateAvailability(authentication.getName(), available));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Verify current password and update password securely")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request) {
        userSettingsService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }
}
