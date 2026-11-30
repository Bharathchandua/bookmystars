package com.example.bookmystars.controller;

import com.example.bookmystars.dto.MarketingCampaignRequest;
import com.example.bookmystars.dto.MarketingCampaignResponse;
import com.example.bookmystars.dto.MarketingInterestResponse;
import com.example.bookmystars.service.MarketingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/marketing")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Marketing & Broadcasts (Admin)", description = "Manage community broadcast ads, targeted announcements and view interested responses")
public class MarketingAdminController {

    private final MarketingService marketingService;

    @GetMapping("/campaigns")
    @Operation(summary = "Get all marketing campaigns for admin with response metrics")
    public ResponseEntity<List<MarketingCampaignResponse>> getAllCampaigns() {
        return ResponseEntity.ok(marketingService.getAllCampaignsForAdmin());
    }

    @PostMapping("/campaigns")
    @Operation(summary = "Create and broadcast a targeted marketing campaign")
    public ResponseEntity<MarketingCampaignResponse> createCampaign(@Valid @RequestBody MarketingCampaignRequest request) {
        log.info("Admin creating marketing campaign: title='{}', targetRole='{}', targetCraft='{}'",
                request.getTitle(), request.getTargetRole(), request.getTargetCraft());
        return ResponseEntity.ok(marketingService.createCampaign(request));
    }

    @PutMapping("/campaigns/{id}")
    @Operation(summary = "Update an existing marketing campaign")
    public ResponseEntity<MarketingCampaignResponse> updateCampaign(
            @PathVariable Long id,
            @Valid @RequestBody MarketingCampaignRequest request) {
        return ResponseEntity.ok(marketingService.updateCampaign(id, request));
    }

    @PutMapping("/campaigns/{id}/toggle")
    @Operation(summary = "Toggle campaign active / inactive status")
    public ResponseEntity<MarketingCampaignResponse> toggleCampaign(@PathVariable Long id) {
        return ResponseEntity.ok(marketingService.toggleCampaignActive(id));
    }

    @DeleteMapping("/campaigns/{id}")
    @Operation(summary = "Delete a marketing campaign")
    public ResponseEntity<Map<String, Object>> deleteCampaign(@PathVariable Long id) {
        marketingService.deleteCampaign(id);
        Map<String, Object> resp = new HashMap<>();
        resp.put("success", true);
        resp.put("message", "Campaign deleted successfully");
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/campaigns/{id}/interests")
    @Operation(summary = "Get all interested users/leads for a specific campaign")
    public ResponseEntity<List<MarketingInterestResponse>> getCampaignInterests(@PathVariable Long id) {
        return ResponseEntity.ok(marketingService.getCampaignInterests(id));
    }

    @PostMapping(value = "/upload-poster", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload poster image for campaign banner")
    public ResponseEntity<Map<String, String>> uploadPoster(@RequestParam("file") MultipartFile file) {
        try {
            String url = marketingService.uploadPoster(file);
            Map<String, String> resp = new HashMap<>();
            resp.put("url", url);
            return ResponseEntity.ok(resp);
        } catch (IOException e) {
            log.error("Failed to upload marketing poster: {}", e.getMessage(), e);
            Map<String, String> err = new HashMap<>();
            err.put("error", "Failed to upload poster: " + e.getMessage());
            return ResponseEntity.internalServerError().body(err);
        }
    }
}
