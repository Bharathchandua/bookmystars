package com.example.bookmystars.service;

import com.example.bookmystars.dto.ChangePasswordRequest;
import com.example.bookmystars.dto.ProfileResponse;
import com.example.bookmystars.dto.SettingsPreferencesRequest;
import com.example.bookmystars.dto.SettingsResponse;
import com.example.bookmystars.dto.UserResponse;
import com.example.bookmystars.model.AccountType;
import com.example.bookmystars.model.User;
import com.example.bookmystars.model.UserSettings;
import com.example.bookmystars.repository.UserRepository;
import com.example.bookmystars.repository.UserSettingsRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserSettingsServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private UserSettingsRepository userSettingsRepository;

    @Mock
    private UserService mockUserService;

    @Mock
    private ProfileService profileService;

    @InjectMocks
    private UserService userService;

    @InjectMocks
    private UserSettingsService userSettingsService;

    @Test
    void changePassword_verifiesCurrentPassword_andRejectsWeakOrWrongInput() {
        User user = User.builder()
                .id(3L)
                .email("talent@bookmystars.com")
                .password("$2a$10$encodedCurrentHash")
                .fullName("Siddesh A N")
                .accountType(AccountType.TALENT)
                .build();

        when(userRepository.findByEmail("talent@bookmystars.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("Wrong@123", "$2a$10$encodedCurrentHash")).thenReturn(false);
        when(passwordEncoder.matches("Siddesh@123", "$2a$10$encodedCurrentHash")).thenReturn(true);
        when(passwordEncoder.matches("NewPass@2026", "$2a$10$encodedCurrentHash")).thenReturn(false);
        when(passwordEncoder.encode("NewPass@2026")).thenReturn("$2a$10$encodedNewHash");

        ResponseStatusException wrongEx = assertThrows(ResponseStatusException.class,
                () -> userService.changePassword("talent@bookmystars.com", new ChangePasswordRequest("Wrong@123", "NewPass@2026")));
        assertEquals(400, wrongEx.getStatusCode().value());

        ResponseStatusException weakEx = assertThrows(ResponseStatusException.class,
                () -> userService.changePassword("talent@bookmystars.com", new ChangePasswordRequest("Siddesh@123", "weak")));
        assertEquals(400, weakEx.getStatusCode().value());

        userService.changePassword("talent@bookmystars.com", new ChangePasswordRequest("Siddesh@123", "NewPass@2026"));
        assertEquals("$2a$10$encodedNewHash", user.getPassword());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void updateAccountDetails_updatesStageNameMobileAndLocation() {
        User user = User.builder()
                .id(3L)
                .email("talent@bookmystars.com")
                .fullName("Siddesh A N")
                .stageName("Sid")
                .mobileNumber("9876543210")
                .location("Bangalore")
                .accountType(AccountType.TALENT)
                .build();

        when(userRepository.findByEmail("talent@bookmystars.com")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse updated = userService.updateAccountDetails("talent@bookmystars.com", Map.of(
                "stageName", "Siddesh",
                "mobileNumber", "9998887776",
                "location", "Bengaluru, India"
        ));

        assertEquals("Siddesh", updated.getStageName());
        assertEquals("9998887776", updated.getMobileNumber());
        assertEquals("Bengaluru, India", updated.getLocation());
    }

    @Test
    void getAndUpdatePreferences_persistsDatabaseSettingsRow() {
        User user = User.builder()
                .id(3L)
                .email("talent@bookmystars.com")
                .fullName("Siddesh A N")
                .accountType(AccountType.TALENT)
                .build();

        UserSettings existing = UserSettings.builder()
                .id(11L)
                .user(user)
                .appearOnline(true)
                .autoMuteVideos(false)
                .auditionAlerts(true)
                .messageSoundAlerts(true)
                .emailNotifications(true)
                .allowDirectBookingRequests(true)
                .showLastSeen(true)
                .build();

        ProfileResponse profileResp = ProfileResponse.builder()
                .id(3L)
                .fullName("Siddesh A N")
                .publicSlug("siddesh-a-n-abc123")
                .isPrivate(false)
                .available(true)
                .build();

        when(userRepository.findByEmail("talent@bookmystars.com")).thenReturn(Optional.of(user));
        when(userSettingsRepository.findByUser(user)).thenReturn(Optional.of(existing));
        when(userSettingsRepository.save(any(UserSettings.class))).thenAnswer(inv -> inv.getArgument(0));
        when(profileService.getProfile("talent@bookmystars.com")).thenReturn(profileResp);

        SettingsPreferencesRequest req = new SettingsPreferencesRequest(
                false, true, true, false, true, false, false
        );

        SettingsResponse updated = userSettingsService.updatePreferences("talent@bookmystars.com", req);
        assertFalse(updated.getAppearOnline());
        assertTrue(updated.getAutoMuteVideos());
        assertTrue(updated.getAuditionAlerts());
        assertFalse(updated.getMessageSoundAlerts());
        assertTrue(updated.getEmailNotifications());
        assertFalse(updated.getAllowDirectBookingRequests());
        assertFalse(updated.getShowLastSeen());
        assertEquals("siddesh-a-n-abc123", updated.getPublicSlug());
        verify(userSettingsRepository, times(1)).save(existing);
    }
}
