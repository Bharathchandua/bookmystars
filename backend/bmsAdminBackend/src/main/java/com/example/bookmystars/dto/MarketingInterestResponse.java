package com.example.bookmystars.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MarketingInterestResponse {

    private Long id;
    private Long campaignId;
    private Long userId;
    private String userName;
    private String userEmail;
    private String userPhone;
    private String userRole;
    private String userCraft;
    private String message;
    private LocalDateTime createdAt;
}
