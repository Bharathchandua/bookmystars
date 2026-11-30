package com.example.bookmystars.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "marketing_campaigns", indexes = {
        @Index(name = "idx_mkt_role", columnList = "target_role"),
        @Index(name = "idx_mkt_craft", columnList = "target_craft"),
        @Index(name = "idx_mkt_active", columnList = "is_active")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MarketingCampaign {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "banner_url", length = 1024)
    private String bannerUrl;

    // Target audience: ALL, TALENT, CLIENT, PARTNER
    @Column(name = "target_role", length = 50)
    @Builder.Default
    private String targetRole = "ALL";

    // Target craft category or specific craft, e.g. "ALL", "Anchor", "Actor", "Dancer"
    @Column(name = "target_craft", length = 120)
    @Builder.Default
    private String targetCraft = "ALL";

    @Column(name = "contact_email", length = 150)
    private String contactEmail;

    @Column(name = "contact_phone", length = 50)
    private String contactPhone;

    @Column(name = "contact_whatsapp", length = 50)
    private String contactWhatsapp;

    @Column(name = "cta_title", length = 100)
    @Builder.Default
    private String ctaTitle = "I'm Interested";

    @Column(name = "cta_link", length = 1024)
    private String ctaLink;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (updatedAt == null) {
            updatedAt = LocalDateTime.now();
        }
        if (isActive == null) {
            isActive = true;
        }
        if (targetRole == null || targetRole.isBlank()) {
            targetRole = "ALL";
        }
        if (targetCraft == null || targetCraft.isBlank()) {
            targetCraft = "ALL";
        }
        if (ctaTitle == null || ctaTitle.isBlank()) {
            ctaTitle = "I'm Interested";
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
