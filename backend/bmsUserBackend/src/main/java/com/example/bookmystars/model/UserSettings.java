package com.example.bookmystars.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserSettings {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "appear_online")
    @Builder.Default
    private Boolean appearOnline = true;

    @Column(name = "auto_mute_videos")
    @Builder.Default
    private Boolean autoMuteVideos = false;

    @Column(name = "audition_alerts")
    @Builder.Default
    private Boolean auditionAlerts = true;

    @Column(name = "message_sound_alerts")
    @Builder.Default
    private Boolean messageSoundAlerts = true;

    @Column(name = "email_notifications")
    @Builder.Default
    private Boolean emailNotifications = true;

    @Column(name = "allow_direct_booking_requests")
    @Builder.Default
    private Boolean allowDirectBookingRequests = true;

    @Column(name = "show_last_seen")
    @Builder.Default
    private Boolean showLastSeen = true;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
