package com.example.bookmystars.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MarketingCampaignResponse {

    private Long id;
    private String title;
    private String description;
    private String bannerUrl;
    private String targetRole;
    private String targetCraft;
    private String contactEmail;
    private String contactPhone;
    private String contactWhatsapp;
    private String ctaTitle;
    private String ctaLink;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Response enrichments
    private long interestedCount;
    private boolean isInterestedByCurrentUser;
}
