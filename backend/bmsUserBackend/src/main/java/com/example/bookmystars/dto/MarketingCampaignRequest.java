package com.example.bookmystars.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MarketingCampaignRequest {

    @NotBlank(message = "Title is required")
    private String title;

    private String description;

    private String bannerUrl;

    // ALL, TALENT, CLIENT, PARTNER
    @Builder.Default
    private String targetRole = "ALL";

    // ALL, or specific craft like Anchor, Actor, Dancer
    @Builder.Default
    private String targetCraft = "ALL";

    private String contactEmail;

    private String contactPhone;

    private String contactWhatsapp;

    @Builder.Default
    private String ctaTitle = "I'm Interested";

    private String ctaLink;

    @Builder.Default
    private Boolean isActive = true;
}
