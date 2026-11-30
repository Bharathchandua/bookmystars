package com.example.bookmystars.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MarketingInterestRequest {

    @NotNull(message = "Campaign ID is required")
    private Long campaignId;

    private Long userId;
    private String userName;
    private String userEmail;
    private String userPhone;
    private String userRole; // TALENT, CLIENT, PARTNER
    private String userCraft;
    private String message;
}
