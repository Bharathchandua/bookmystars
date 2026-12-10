package com.example.bookmystars.service;

import com.example.bookmystars.dto.ChangePasswordRequest;
import com.example.bookmystars.dto.ProfileResponse;
import com.example.bookmystars.dto.ProfileUpdateRequest;
import com.example.bookmystars.dto.SettingsPreferencesRequest;
import com.example.bookmystars.dto.SettingsResponse;
import com.example.bookmystars.model.User;
import com.example.bookmystars.model.UserSettings;
import com.example.bookmystars.repository.UserRepository;
import com.example.bookmystars.repository.UserSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserSettingsService {

    private final UserRepository userRepository;
    private final UserSettingsRepository userSettingsRepository;
    private final UserService userService;
    private final ProfileService profileService;

    public SettingsResponse getSettings(String email) {
        User user = findUser(email);
        ProfileResponse profileResp = profileService.getProfile(email);
        UserSettings settings = getOrCreateSettings(user);
        return buildResponse(user, profileResp, settings);
    }

    public SettingsResponse updatePreferences(String email, SettingsPreferencesRequest request) {
        User user = findUser(email);
        UserSettings settings = getOrCreateSettings(user);

        if (request != null) {
            if (request.getAppearOnline() != null) {
                settings.setAppearOnline(request.getAppearOnline());
            }
            if (request.getAutoMuteVideos() != null) {
                settings.setAutoMuteVideos(request.getAutoMuteVideos());
            }
            if (request.getAuditionAlerts() != null) {
                settings.setAuditionAlerts(request.getAuditionAlerts());
            }
            if (request.getMessageSoundAlerts() != null) {
                settings.setMessageSoundAlerts(request.getMessageSoundAlerts());
            }
            if (request.getEmailNotifications() != null) {
                settings.setEmailNotifications(request.getEmailNotifications());
            }
            if (request.getAllowDirectBookingRequests() != null) {
                settings.setAllowDirectBookingRequests(request.getAllowDirectBookingRequests());
            }
            if (request.getShowLastSeen() != null) {
                settings.setShowLastSeen(request.getShowLastSeen());
            }
        }
        settings.setUpdatedAt(LocalDateTime.now());
        UserSettings saved = userSettingsRepository.save(settings);
        ProfileResponse profileResp = profileService.getProfile(email);
        return buildResponse(user, profileResp, saved);
    }

    public SettingsResponse updateAccount(String email, Map<String, Object> updates) {
        userService.updateAccountDetails(email, updates);
        if (updates != null) {
            ProfileUpdateRequest profileReq = ProfileUpdateRequest.builder()
                    .fullName(asString(updates.get("fullName")))
                    .stageName(asString(updates.get("stageName")))
                    .location(asString(updates.get("location")))
                    .customProfession(asString(updates.get("customProfession")))
                    .languages(asString(updates.get("languages")))
                    .dayRate(asString(updates.get("dayRate")))
                    .about(asString(updates.get("about")))
                    .build();
            profileService.updateProfile(email, profileReq);
        }
        return getSettings(email);
    }

    public SettingsResponse updatePrivacy(String email, Boolean isPrivate) {
        profileService.updatePrivacy(email, Boolean.TRUE.equals(isPrivate));
        return getSettings(email);
    }

    public SettingsResponse updateAvailability(String email, Boolean available) {
        profileService.updateAvailability(email, Boolean.TRUE.equals(available));
        return getSettings(email);
    }

    public void changePassword(String email, ChangePasswordRequest request) {
        userService.changePassword(email, request);
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private UserSettings getOrCreateSettings(User user) {
        return userSettingsRepository.findByUser(user)
                .orElseGet(() -> userSettingsRepository.save(UserSettings.builder()
                        .user(user)
                        .appearOnline(true)
                        .autoMuteVideos(false)
                        .auditionAlerts(true)
                        .messageSoundAlerts(true)
                        .emailNotifications(true)
                        .allowDirectBookingRequests(true)
                        .showLastSeen(true)
                        .updatedAt(LocalDateTime.now())
                        .build()));
    }

    private String asString(Object val) {
        return val instanceof String s ? s : null;
    }

    private SettingsResponse buildResponse(User user, ProfileResponse profile, UserSettings settings) {
        return SettingsResponse.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .fullName(profile != null && profile.getFullName() != null ? profile.getFullName() : user.getFullName())
                .stageName(profile != null && profile.getStageName() != null ? profile.getStageName() : user.getStageName())
                .mobileNumber(user.getMobileNumber())
                .location(profile != null && profile.getLocation() != null ? profile.getLocation() : user.getLocation())
                .accountType(user.getAccountType())
                .verificationStatus(user.getVerificationStatus())
                .customProfession(profile != null ? profile.getCustomProfession() : user.getCustomProfession())
                .languages(profile != null ? profile.getLanguages() : null)
                .dayRate(profile != null ? profile.getDayRate() : null)
                .about(profile != null ? profile.getAbout() : null)
                .profilePhoto(profile != null ? profile.getProfilePhoto() : null)
                .publicSlug(profile != null ? profile.getPublicSlug() : null)
                .isPrivate(profile != null ? Boolean.TRUE.equals(profile.getIsPrivate()) : Boolean.FALSE)
                .available(profile == null || profile.getAvailable() == null || profile.getAvailable())
                .memberSince(profile != null ? profile.getMemberSince() : null)
                .appearOnline(!Boolean.FALSE.equals(settings.getAppearOnline()))
                .autoMuteVideos(Boolean.TRUE.equals(settings.getAutoMuteVideos()))
                .auditionAlerts(!Boolean.FALSE.equals(settings.getAuditionAlerts()))
                .messageSoundAlerts(!Boolean.FALSE.equals(settings.getMessageSoundAlerts()))
                .emailNotifications(!Boolean.FALSE.equals(settings.getEmailNotifications()))
                .allowDirectBookingRequests(!Boolean.FALSE.equals(settings.getAllowDirectBookingRequests()))
                .showLastSeen(!Boolean.FALSE.equals(settings.getShowLastSeen()))
                .updatedAt(settings.getUpdatedAt())
                .build();
    }
}
