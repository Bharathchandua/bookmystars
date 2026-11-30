package com.example.bookmystars.service;

import com.example.bookmystars.dto.*;
import com.example.bookmystars.model.MarketingCampaign;
import com.example.bookmystars.model.MarketingInterest;
import com.example.bookmystars.repository.MarketingCampaignRepository;
import com.example.bookmystars.repository.MarketingInterestRepository;
import com.example.bookmystars.util.UploadStorageUtil;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class MarketingService {

    private final MarketingCampaignRepository campaignRepository;
    private final MarketingInterestRepository interestRepository;
    private final JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void initTable() {
        try {
            log.info("MarketingService: verifying marketing_campaigns and marketing_campaign_interests schema...");

            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS marketing_campaigns (
                    id BIGSERIAL PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    description TEXT,
                    banner_url VARCHAR(1024),
                    target_role VARCHAR(50) DEFAULT 'ALL',
                    target_craft VARCHAR(120) DEFAULT 'ALL',
                    contact_email VARCHAR(150),
                    contact_phone VARCHAR(50),
                    contact_whatsapp VARCHAR(50),
                    cta_title VARCHAR(100) DEFAULT 'I''m Interested',
                    cta_link VARCHAR(1024),
                    is_active BOOLEAN DEFAULT TRUE,
                    created_at TIMESTAMP,
                    updated_at TIMESTAMP
                );
            """);

            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS marketing_campaign_interests (
                    id BIGSERIAL PRIMARY KEY,
                    campaign_id BIGINT NOT NULL,
                    user_id BIGINT,
                    user_name VARCHAR(150),
                    user_email VARCHAR(150),
                    user_phone VARCHAR(50),
                    user_role VARCHAR(50),
                    user_craft VARCHAR(120),
                    message TEXT,
                    created_at TIMESTAMP
                );
            """);

            log.info("MarketingService: schema checked and initialized successfully.");
        } catch (Exception e) {
            log.warn("MarketingService: notice during schema initialization (tables may already exist): {}", e.getMessage());
        }
    }

    @Transactional
    public MarketingCampaignResponse createCampaign(MarketingCampaignRequest req) {
        MarketingCampaign campaign = MarketingCampaign.builder()
                .title(req.getTitle().trim())
                .description(req.getDescription())
                .bannerUrl(req.getBannerUrl())
                .targetRole(req.getTargetRole() != null && !req.getTargetRole().isBlank() ? req.getTargetRole().trim().toUpperCase() : "ALL")
                .targetCraft(req.getTargetCraft() != null && !req.getTargetCraft().isBlank() ? req.getTargetCraft().trim() : "ALL")
                .contactEmail(req.getContactEmail())
                .contactPhone(req.getContactPhone())
                .contactWhatsapp(req.getContactWhatsapp())
                .ctaTitle(req.getCtaTitle() != null && !req.getCtaTitle().isBlank() ? req.getCtaTitle().trim() : "I'm Interested")
                .ctaLink(req.getCtaLink())
                .isActive(req.getIsActive() != null ? req.getIsActive() : true)
                .build();

        campaign = campaignRepository.save(campaign);
        return mapToResponse(campaign, 0, false);
    }

    @Transactional
    public MarketingCampaignResponse updateCampaign(Long id, MarketingCampaignRequest req) {
        MarketingCampaign campaign = campaignRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Campaign not found with ID: " + id));

        if (req.getTitle() != null && !req.getTitle().isBlank()) {
            campaign.setTitle(req.getTitle().trim());
        }
        campaign.setDescription(req.getDescription());
        campaign.setBannerUrl(req.getBannerUrl());
        if (req.getTargetRole() != null && !req.getTargetRole().isBlank()) {
            campaign.setTargetRole(req.getTargetRole().trim().toUpperCase());
        }
        if (req.getTargetCraft() != null && !req.getTargetCraft().isBlank()) {
            campaign.setTargetCraft(req.getTargetCraft().trim());
        }
        campaign.setContactEmail(req.getContactEmail());
        campaign.setContactPhone(req.getContactPhone());
        campaign.setContactWhatsapp(req.getContactWhatsapp());
        if (req.getCtaTitle() != null && !req.getCtaTitle().isBlank()) {
            campaign.setCtaTitle(req.getCtaTitle().trim());
        }
        campaign.setCtaLink(req.getCtaLink());
        if (req.getIsActive() != null) {
            campaign.setIsActive(req.getIsActive());
        }

        campaign = campaignRepository.save(campaign);
        long count = interestRepository.countByCampaignId(campaign.getId());
        return mapToResponse(campaign, count, false);
    }

    @Transactional
    public void deleteCampaign(Long id) {
        campaignRepository.deleteById(id);
    }

    @Transactional
    public MarketingCampaignResponse toggleCampaignActive(Long id) {
        MarketingCampaign campaign = campaignRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Campaign not found with ID: " + id));
        campaign.setIsActive(!Boolean.TRUE.equals(campaign.getIsActive()));
        campaign = campaignRepository.save(campaign);
        long count = interestRepository.countByCampaignId(campaign.getId());
        return mapToResponse(campaign, count, false);
    }

    @Transactional(readOnly = true)
    public List<MarketingCampaignResponse> getAllCampaignsForAdmin() {
        List<MarketingCampaign> campaigns = campaignRepository.findAllByOrderByCreatedAtDesc();
        return campaigns.stream().map(c -> {
            long count = interestRepository.countByCampaignId(c.getId());
            return mapToResponse(c, count, false);
        }).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<MarketingInterestResponse> getCampaignInterests(Long campaignId) {
        return interestRepository.findByCampaignIdOrderByCreatedAtDesc(campaignId)
                .stream()
                .map(this::mapInterestToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<MarketingCampaignResponse> getFeedForUser(String role, String craft, Long userId, String email) {
        List<MarketingCampaign> campaigns;

        String sanitizedRole = role != null && !role.isBlank() ? role.trim().toUpperCase() : "ALL";
        String sanitizedCraft = craft != null && !craft.isBlank() ? craft.trim() : null;

        if ("TALENT".equalsIgnoreCase(sanitizedRole) && sanitizedCraft != null && !sanitizedCraft.equalsIgnoreCase("ALL")) {
            campaigns = campaignRepository.findFeedByRoleAndCraft(sanitizedRole, sanitizedCraft);
        } else if (!"ALL".equalsIgnoreCase(sanitizedRole)) {
            campaigns = campaignRepository.findFeedByRole(sanitizedRole);
        } else {
            campaigns = campaignRepository.findByIsActiveTrueOrderByCreatedAtDesc();
        }

        Set<Long> interestedCampaignIds = new HashSet<>();
        if (userId != null && userId > 0) {
            interestRepository.findByUserId(userId).forEach(i -> interestedCampaignIds.add(i.getCampaignId()));
        }
        if (email != null && !email.isBlank()) {
            interestRepository.findByUserEmailIgnoreCase(email.trim()).forEach(i -> interestedCampaignIds.add(i.getCampaignId()));
        }

        return campaigns.stream().map(c -> {
            long count = interestRepository.countByCampaignId(c.getId());
            boolean isInterested = interestedCampaignIds.contains(c.getId());
            return mapToResponse(c, count, isInterested);
        }).collect(Collectors.toList());
    }

    @Transactional
    public MarketingInterestResponse recordInterest(MarketingInterestRequest req) {
        MarketingCampaign campaign = campaignRepository.findById(req.getCampaignId())
                .orElseThrow(() -> new IllegalArgumentException("Campaign not found with ID: " + req.getCampaignId()));

        if (!Boolean.TRUE.equals(campaign.getIsActive())) {
            throw new IllegalStateException("This opportunity is no longer active");
        }

        // Check if already registered
        if (req.getUserId() != null && req.getUserId() > 0) {
            Optional<MarketingInterest> existing = interestRepository.findFirstByCampaignIdAndUserId(req.getCampaignId(), req.getUserId());
            if (existing.isPresent()) {
                return mapInterestToResponse(existing.get());
            }
        }

        if (req.getUserEmail() != null && !req.getUserEmail().isBlank()) {
            Optional<MarketingInterest> existing = interestRepository.findFirstByCampaignIdAndUserEmailIgnoreCase(req.getCampaignId(), req.getUserEmail().trim());
            if (existing.isPresent()) {
                return mapInterestToResponse(existing.get());
            }
        }

        MarketingInterest interest = MarketingInterest.builder()
                .campaignId(req.getCampaignId())
                .userId(req.getUserId())
                .userName(req.getUserName())
                .userEmail(req.getUserEmail())
                .userPhone(req.getUserPhone())
                .userRole(req.getUserRole())
                .userCraft(req.getUserCraft())
                .message(req.getMessage())
                .build();

        interest = interestRepository.save(interest);
        return mapInterestToResponse(interest);
    }

    @Transactional(readOnly = true)
    public Set<Long> getMyInterestedCampaignIds(Long userId, String email) {
        Set<Long> ids = new HashSet<>();
        if (userId != null && userId > 0) {
            interestRepository.findByUserId(userId).forEach(i -> ids.add(i.getCampaignId()));
        }
        if (email != null && !email.isBlank()) {
            interestRepository.findByUserEmailIgnoreCase(email.trim()).forEach(i -> ids.add(i.getCampaignId()));
        }
        return ids;
    }

    public String uploadPoster(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty or missing");
        }

        Path base = UploadStorageUtil.getBaseUploadDir();
        Path marketingDir = base.resolve("marketing");
        if (!Files.exists(marketingDir)) {
            Files.createDirectories(marketingDir);
        }

        String orig = file.getOriginalFilename();
        String ext = "";
        if (orig != null && orig.contains(".")) {
            ext = orig.substring(orig.lastIndexOf("."));
        }
        String fileName = "mkt_" + System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 8) + ext;
        Path target = marketingDir.resolve(fileName);
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

        return "/uploads/marketing/" + fileName;
    }

    private MarketingCampaignResponse mapToResponse(MarketingCampaign c, long count, boolean isInterested) {
        return MarketingCampaignResponse.builder()
                .id(c.getId())
                .title(c.getTitle())
                .description(c.getDescription())
                .bannerUrl(c.getBannerUrl())
                .targetRole(c.getTargetRole())
                .targetCraft(c.getTargetCraft())
                .contactEmail(c.getContactEmail())
                .contactPhone(c.getContactPhone())
                .contactWhatsapp(c.getContactWhatsapp())
                .ctaTitle(c.getCtaTitle())
                .ctaLink(c.getCtaLink())
                .isActive(c.getIsActive())
                .createdAt(c.getCreatedAt())
                .updatedAt(c.getUpdatedAt())
                .interestedCount(count)
                .isInterestedByCurrentUser(isInterested)
                .build();
    }

    private MarketingInterestResponse mapInterestToResponse(MarketingInterest i) {
        return MarketingInterestResponse.builder()
                .id(i.getId())
                .campaignId(i.getCampaignId())
                .userId(i.getUserId())
                .userName(i.getUserName())
                .userEmail(i.getUserEmail())
                .userPhone(i.getUserPhone())
                .userRole(i.getUserRole())
                .userCraft(i.getUserCraft())
                .message(i.getMessage())
                .createdAt(i.getCreatedAt())
                .build();
    }
}
