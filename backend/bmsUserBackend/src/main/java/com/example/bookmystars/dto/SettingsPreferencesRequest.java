package com.example.bookmystars.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SettingsPreferencesRequest {
    private Boolean appearOnline;
    private Boolean autoMuteVideos;
    private Boolean auditionAlerts;
    private Boolean messageSoundAlerts;
    private Boolean emailNotifications;
    private Boolean allowDirectBookingRequests;
    private Boolean showLastSeen;
}
