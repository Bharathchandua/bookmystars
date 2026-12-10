package com.example.bookmystars.dto;

import com.example.bookmystars.model.AccountType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SettingsResponse {
    private Long userId;
    private String email;
    private String fullName;
    private String stageName;
    private String mobileNumber;
    private String location;
    private AccountType accountType;
    private String verificationStatus;

    private String customProfession;
    private String languages;
    private String dayRate;
    private String about;
    private String profilePhoto;
    private String publicSlug;
    private Boolean isPrivate;
    private Boolean available;
    private LocalDate memberSince;

    private Boolean appearOnline;
    private Boolean autoMuteVideos;
    private Boolean auditionAlerts;
    private Boolean messageSoundAlerts;
    private Boolean emailNotifications;
    private Boolean allowDirectBookingRequests;
    private Boolean showLastSeen;
    private LocalDateTime updatedAt;
}
