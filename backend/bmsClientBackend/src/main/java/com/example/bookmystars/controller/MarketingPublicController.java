package com.example.bookmystars.controller;

import com.example.bookmystars.dto.MarketingCampaignResponse;
import com.example.bookmystars.dto.MarketingInterestRequest;
import com.example.bookmystars.dto.MarketingInterestResponse;
import com.example.bookmystars.service.MarketingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/marketing")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Marketing & Opportunities Feed", description = "Targeted marketing ads and opportunities for talents, clients and partners")
public class MarketingPublicController {

    private final MarketingService marketingService;

    @GetMapping("/feed")
    @Operation(summary = "Get targeted marketing feed for user based on role and craft")
    public ResponseEntity<List<MarketingCampaignResponse>> getFeed(
            @RequestParam(value = "role", required = false, defaultValue = "ALL") String role,
            @RequestParam(value = "craft", required = false) String craft,
            @RequestParam(value = "userId", required = false) Long userId,
            @RequestParam(value = "email", required = false) String email) {
        return ResponseEntity.ok(marketingService.getFeedForUser(role, craft, userId, email));
    }

    @PostMapping("/interest")
    @Operation(summary = "Register interest in a marketing campaign or opportunity")
    public ResponseEntity<MarketingInterestResponse> expressInterest(@Valid @RequestBody MarketingInterestRequest request) {
        log.info("User registered interest: campaignId={}, userId={}, email='{}', role='{}', craft='{}'",
                request.getCampaignId(), request.getUserId(), request.getUserEmail(), request.getUserRole(), request.getUserCraft());
        return ResponseEntity.ok(marketingService.recordInterest(request));
    }

    @GetMapping("/my-interests")
    @Operation(summary = "Get list of campaign IDs the current user has expressed interest in")
    public ResponseEntity<Set<Long>> getMyInterests(
            @RequestParam(value = "userId", required = false) Long userId,
            @RequestParam(value = "email", required = false) String email) {
        return ResponseEntity.ok(marketingService.getMyInterestedCampaignIds(userId, email));
    }
}
