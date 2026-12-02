package com.example.bookmystars.service;

import com.example.bookmystars.dto.*;
import com.example.bookmystars.model.*;
import com.example.bookmystars.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final PortfolioRepository portfolioRepository;
    private final VideoRepository videoRepository;
    private final WorkExperienceRepository workExperienceRepository;
    private final MeasurementRepository measurementRepository;
    private final AudioRepository audioRepository;
    private final UserDocumentRepository userDocumentRepository;
    private final ProfileAccessRequestRepository profileAccessRequestRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate;

    private void broadcastProfileEvent(
            Long userId,
            Boolean isPrivate,
            String eventType,
            Long requesterId,
            String requesterEmail,
            String accessStatus) {
        if (messagingTemplate == null || userId == null) return;
        try {
            java.util.Map<String, Object> payload = new java.util.HashMap<>();
            payload.put("type", eventType);
            payload.put("userId", userId);
            payload.put("isPrivate", Boolean.TRUE.equals(isPrivate));
            if (requesterId != null) payload.put("requesterId", requesterId);
            if (requesterEmail != null) payload.put("requesterEmail", requesterEmail);
            if (accessStatus != null) payload.put("accessStatus", accessStatus);
            payload.put("timestamp", System.currentTimeMillis());
            messagingTemplate.convertAndSend("/topic/profile/" + userId, (Object) payload);
            messagingTemplate.convertAndSend("/topic/profile-updates", (Object) payload);
        } catch (Exception ignored) {}
    }

    private boolean isPublicPortfolioDocument(UserDocument d) {
        String cat = d.getCategory() != null ? d.getCategory().toLowerCase() : "";
        String title = d.getTitle() != null ? d.getTitle().toLowerCase() : "";
        String combined = cat + " " + title;
        return !combined.contains("kyc")
                && !combined.contains("aadhar")
                && !combined.contains("aadhaar")
                && !combined.contains("pan card")
                && !combined.matches(".*\\bpan\\b.*")
                && !combined.contains("passport")
                && !combined.contains("id proof")
                && !combined.contains("identity")
                && !combined.contains("driving")
                && !combined.contains("licen")
                && !combined.contains("bank")
                && !combined.contains("govt")
                && !combined.contains("government")
                && !combined.contains("private");
    }

    private static final java.security.SecureRandom SLUG_RANDOM = new java.security.SecureRandom();
    private static final String SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

    private String randomSlugSuffix(int len) {
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) {
            sb.append(SLUG_ALPHABET.charAt(SLUG_RANDOM.nextInt(SLUG_ALPHABET.length())));
        }
        return sb.toString();
    }

    private String ensurePublicSlug(User user, Profile profile) {
        if (profile.getPublicSlug() != null && !profile.getPublicSlug().isBlank()) {
            return profile.getPublicSlug();
        }
        String baseName = user.getFullName() != null && !user.getFullName().isBlank()
                ? user.getFullName()
                : (user.getStageName() != null && !user.getStageName().isBlank() ? user.getStageName() : "talent");
        String clean = baseName.toLowerCase(java.util.Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (clean.isEmpty()) clean = "talent";
        if (clean.length() > 36) clean = clean.substring(0, 36).replaceAll("-+$", "");
        String candidate = clean + "-" + randomSlugSuffix(6);
        int tries = 0;
        while (profileRepository.findByPublicSlugIgnoreCase(candidate).isPresent() && tries < 5) {
            candidate = clean + "-" + randomSlugSuffix(7);
            tries++;
        }
        profile.setPublicSlug(candidate);
        if (profile.getId() != null) {
            profileRepository.save(profile);
        }
        return candidate;
    }

    private ProfileResponse buildSanitizedPublicProfileResponse(User user, Profile profile, boolean isPrivate, String publicSlug) {
        return ProfileResponse.builder()
                .id(user.getId())
                .accountType(user.getAccountType())
                .fullName(user.getFullName())
                .stageName(user.getStageName())
                // Strict privacy hygiene: never leak email, mobileNumber, dateOfBirth, or internal flags on public showcase
                .gender(user.getGender())
                .location(user.getLocation())
                .profileTypes(user.getProfileTypes())
                .profilePhoto(profile.getProfilePhoto())
                .about(profile.getAbout())
                .languages(profile.getLanguages())
                .actingLanguages(profile.getActingLanguages())
                .talentCategory(profile.getTalentCategory())
                .workType(profile.getWorkType())
                .dayRate(profile.getDayRate())
                .yearsExperience(profile.getYearsExperience())
                .projectsCompleted(profile.getProjectsCompleted())
                .brandsWorked(profile.getBrandsWorked())
                .magazineFeatures(profile.getMagazineFeatures())
                .available(profile.getAvailable())
                .openForNewProjects(profile.getOpenForNewProjects())
                .nextAvailableFrom(profile.getNextAvailableFrom())
                .memberSince(profile.getMemberSince())
                .isApproved(user.getIsApproved())
                .verificationStatus(user.getVerificationStatus())
                .isPrivate(isPrivate)
                .customProfession(profile.getCustomProfession() != null ? profile.getCustomProfession() : user.getCustomProfession())
                .primaryProfession(profile.getPrimaryProfession() != null ? profile.getPrimaryProfession() : user.getPrimaryProfession())
                .publicSlug(publicSlug)
                .skills(profile.getSkills() != null ? new java.util.HashSet<>(profile.getSkills()) : java.util.Collections.emptySet())
                .build();
    }

    public ShareResponse getShareProfileInfo(String email, String origin) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Profile profile = profileRepository.findByUser(user)
                .orElseGet(() -> profileRepository.save(Profile.builder()
                        .user(user)
                        .about("Welcome to my profile!")
                        .available(true)
                        .openForNewProjects(true)
                        .yearsExperience(0)
                        .projectsCompleted(0)
                        .brandsWorked(0)
                        .magazineFeatures(0)
                        .memberSince(LocalDate.now())
                        .isPrivate(false)
                        .build()));

        String publicSlug = ensurePublicSlug(user, profile);

        String baseUrl = (origin != null && !origin.isBlank()
                && !origin.contains("localhost") && !origin.contains("127.0.0.1"))
                ? origin.replaceAll("/+$", "")
                : "https://userbms.pages.dev";
        String shareUrl = baseUrl + "/talent/" + publicSlug;
        int dashIdx = publicSlug.lastIndexOf('-');
        String shortSuffix = dashIdx >= 0 && dashIdx < publicSlug.length() - 1
                ? publicSlug.substring(dashIdx + 1).toUpperCase(java.util.Locale.ROOT)
                : String.valueOf(user.getId());
        String shareCode = "BMS-" + shortSuffix;

        String professionalWhatsAppMessage = 
                "Official Talent & Casting Profile: " + user.getFullName() + "\n\n" +
                "Dear Casting Director / Production Team,\n\n" +
                "Please review my verified talent portfolio, showreels, and physical attributes on Book My Stars:\n" +
                shareUrl + "\n\n" +
                "Talent ID: " + shareCode + "\n" +
                "Available for casting calls, commercial shoots, runway, and feature productions.";

        String emailSubject = "Official Talent Portfolio - " + user.getFullName() + " (" + shareCode + ")";
        String emailBody = 
                "Dear Casting Director / Production Team,\r\n\r\n" +
                "I am pleased to share my official talent profile and portfolio on Book My Stars:\r\n\r\n" +
                "Profile & Showreels: " + shareUrl + "\r\n" +
                "Talent ID: " + shareCode + "\r\n\r\n" +
                "Available for casting calls, commercial campaigns, fashion shoots, and feature productions.\r\n\r\n" +
                "Warm regards,\r\n" +
                user.getFullName();

        String encodedSubject = java.net.URLEncoder.encode(emailSubject, java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20");
        String encodedBody = java.net.URLEncoder.encode(emailBody, java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20");
        String mailtoUrl = "mailto:?subject=" + encodedSubject + "&body=" + encodedBody;
        String gmailUrl = "https://mail.google.com/mail/?view=cm&fs=1&tf=1&su=" + encodedSubject + "&body=" + encodedBody;
        String outlookUrl = "https://outlook.live.com/mail/0/deeplink/compose?subject=" + encodedSubject + "&body=" + encodedBody;

        return ShareResponse.builder()
                .userId(user.getId())
                .publicSlug(publicSlug)
                .fullName(user.getFullName())
                .shareUrl(shareUrl)
                .shareCode(shareCode)
                .shareTitle(user.getFullName() + " | Book My Stars Talent Profile")
                .shareDescription("Official talent portfolio, showreels, measurements and credits for " + user.getFullName() + ".")
                .whatsappUrl("https://api.whatsapp.com/send?text=" + java.net.URLEncoder.encode(professionalWhatsAppMessage, java.nio.charset.StandardCharsets.UTF_8))
                .emailSubject(emailSubject)
                .emailBody(emailBody)
                .emailUrl(mailtoUrl)
                .gmailUrl(gmailUrl)
                .outlookUrl(outlookUrl)
                .totalViews(120L)
                .build();
    }

    public PublicProfileResponse getPublicProfileByIdentifier(
            String identifier,
            org.springframework.security.core.Authentication authentication,
            String viewerEmail,
            String previewAs) {
        if (identifier == null || identifier.isBlank()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.NOT_FOUND, "Profile not found");
        }
        String trimmed = identifier.trim();
        java.util.Optional<Profile> bySlug = profileRepository.findByPublicSlugIgnoreCase(trimmed);
        if (bySlug.isPresent() && bySlug.get().getUser() != null) {
            return getPublicProfile(bySlug.get().getUser().getId(), authentication, viewerEmail, previewAs);
        }
        if (trimmed.matches("^\\d+$")) {
            if (authentication == null || !authentication.isAuthenticated()) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND,
                        "Profile link not found. Please open the user's shared profile link.");
            }
            return getPublicProfile(Long.parseLong(trimmed), authentication, viewerEmail, previewAs);
        }
        throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_FOUND, "Profile not found");
    }

    public PublicProfileResponse getPublicProfile(Long userId) {
        return getPublicProfile(userId, null, null, null);
    }

    public PublicProfileResponse getPublicProfile(Long userId, org.springframework.security.core.Authentication authentication, String viewerEmail) {
        return getPublicProfile(userId, authentication, viewerEmail, null);
    }

    public PublicProfileResponse getPublicProfile(Long userId, org.springframework.security.core.Authentication authentication, String viewerEmail, String previewAs) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Profile profile = profileRepository.findByUser(user)
                .orElseGet(() -> Profile.builder()
                        .user(user)
                        .about("Welcome to my profile!")
                        .available(true)
                        .openForNewProjects(true)
                        .yearsExperience(0)
                        .projectsCompleted(0)
                        .brandsWorked(0)
                        .magazineFeatures(0)
                        .memberSince(LocalDate.now())
                        .isPrivate(false)
                        .build());

        boolean isPrivate = Boolean.TRUE.equals(profile.getIsPrivate());
        boolean forceVisitorPreview = "visitor".equalsIgnoreCase(previewAs) || "public".equalsIgnoreCase(previewAs);
        String accessStatus = "PUBLIC";

        if (isPrivate) {
            boolean isOwner = !forceVisitorPreview
                    && authentication != null
                    && authentication.isAuthenticated()
                    && authentication.getName() != null
                    && authentication.getName().equalsIgnoreCase(user.getEmail());

            boolean isAdmin = !forceVisitorPreview
                    && authentication != null
                    && authentication.isAuthenticated()
                    && authentication.getAuthorities() != null
                    && authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().toUpperCase().contains("ADMIN"));

            if (isOwner || isAdmin) {
                accessStatus = "APPROVED";
            } else {
                User requester = null;
                if (!forceVisitorPreview && authentication != null && authentication.isAuthenticated() && authentication.getName() != null) {
                    requester = userRepository.findByEmail(authentication.getName()).orElse(null);
                }

                ProfileAccessRequest req = null;
                if (requester != null) {
                    req = profileAccessRequestRepository.findByTalentAndRequester(user, requester).orElse(null);
                }
                if (req == null && !forceVisitorPreview && viewerEmail != null && !viewerEmail.isBlank()) {
                    req = profileAccessRequestRepository.findByTalentAndRequesterEmailIgnoreCase(user, viewerEmail.trim()).orElse(null);
                }

                if (req != null) {
                    if (req.getStatus() == AccessRequestStatus.APPROVED) {
                        accessStatus = "APPROVED";
                    } else if (req.getStatus() == AccessRequestStatus.PENDING) {
                        accessStatus = "PENDING";
                    } else if (req.getStatus() == AccessRequestStatus.REJECTED) {
                        accessStatus = "REJECTED";
                    }
                } else {
                    accessStatus = "LOCKED";
                }
            }
        }

        String publicSlug = ensurePublicSlug(user, profile);

        // If locked/pending/rejected, mask all private content (avatar, bio, portfolio, videos, measurements, docs, etc.)
        if ("LOCKED".equals(accessStatus) || "PENDING".equals(accessStatus) || "REJECTED".equals(accessStatus)) {
            return PublicProfileResponse.builder()
                    .profile(ProfileResponse.builder()
                            .id(user.getId())
                            .accountType(user.getAccountType())
                            .fullName(user.getFullName())
                            .stageName(user.getStageName())
                            .location(user.getLocation())
                            .profileTypes(user.getProfileTypes())
                            .customProfession(profile.getCustomProfession() != null ? profile.getCustomProfession() : user.getCustomProfession())
                            .primaryProfession(profile.getPrimaryProfession() != null ? profile.getPrimaryProfession() : user.getPrimaryProfession())
                            .publicSlug(publicSlug)
                            .profilePhoto(null)
                            .isPrivate(true)
                            .build())
                    .portfolio(java.util.Collections.emptyList())
                    .videos(java.util.Collections.emptyList())
                    .workExperiences(java.util.Collections.emptyList())
                    .measurements(null)
                    .audios(java.util.Collections.emptyList())
                    .documents(java.util.Collections.emptyList())
                    .isPrivate(true)
                    .accessStatus(accessStatus)
                    .publicSlug(publicSlug)
                    .build();
        }

        ProfileResponse profileResponse = buildSanitizedPublicProfileResponse(user, profile, isPrivate, publicSlug);

        // Full public or approved view
        List<PortfolioResponse> portfolio = portfolioRepository.findByUser(user).stream()
                .filter(p -> p.getStatus() == null || "APPROVED".equalsIgnoreCase(p.getStatus()))
                .map(p -> PortfolioResponse.builder()
                        .id(p.getId())
                        .imageUrl(p.getImageUrl())
                        .title(p.getTitle())
                        .category(p.getCategory())
                        .status(p.getStatus() != null ? p.getStatus() : "APPROVED")
                        .createdAt(p.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        List<VideoResponse> videos = videoRepository.findByUser(user).stream()
                .filter(v -> v.getStatus() == null || "APPROVED".equalsIgnoreCase(v.getStatus()))
                .map(v -> VideoResponse.builder()
                        .id(v.getId())
                        .title(v.getTitle())
                        .category(v.getCategory())
                        .videoUrl(v.getVideoUrl())
                        .thumbnailUrl(v.getThumbnailUrl())
                        .duration(v.getDuration())
                        .year(v.getYear())
                        .views(v.getViews())
                        .status(v.getStatus() != null ? v.getStatus() : "APPROVED")
                        .createdAt(v.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        List<WorkExperienceResponse> workExperiences = workExperienceRepository.findByUser(user).stream()
                .map(w -> WorkExperienceResponse.builder()
                        .id(w.getId())
                        .company(w.getCompany())
                        .title(w.getTitle())
                        .description(w.getDescription())
                        .category(w.getCategory())
                        .startDate(w.getStartDate())
                        .endDate(w.getEndDate())
                        .build())
                .collect(Collectors.toList());

        MeasurementResponse measurementResponse = measurementRepository.findByUser(user)
                .map(m -> MeasurementResponse.builder()
                        .id(m.getId())
                        .height(m.getHeight())
                        .bust(m.getBust())
                        .waist(m.getWaist())
                        .hips(m.getHips())
                        .dressSize(m.getDressSize())
                        .shoeSize(m.getShoeSize())
                        .hairColor(m.getHairColor())
                        .eyeColor(m.getEyeColor())
                        .skinTone(m.getSkinTone())
                        .bodyType(m.getBodyType())
                        .updatedAt(m.getUpdatedAt())
                        .build())
                .orElse(null);

        List<AudioResponse> audios = audioRepository.findByUser(user).stream()
                .filter(a -> a.getStatus() == null || "APPROVED".equalsIgnoreCase(a.getStatus()))
                .map(a -> AudioResponse.builder()
                        .id(a.getId())
                        .title(a.getTitle())
                        .category(a.getCategory())
                        .audioUrl(a.getAudioUrl())
                        .format(a.getFormat())
                        .duration(a.getDuration())
                        .sizeStr(a.getSizeStr())
                        .status(a.getStatus() != null ? a.getStatus() : "APPROVED")
                        .createdAt(a.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        List<DocumentResponse> documents = userDocumentRepository.findByUser(user).stream()
                .filter(this::isPublicPortfolioDocument)
                .map(d -> DocumentResponse.builder()
                        .id(d.getId())
                        .title(d.getTitle())
                        .category(d.getCategory())
                        .fileUrl(d.getFileUrl())
                        .format(d.getFormat())
                        .sizeStr(d.getSizeStr())
                        .createdAt(d.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        return PublicProfileResponse.builder()
                .profile(profileResponse)
                .portfolio(portfolio)
                .videos(videos)
                .workExperiences(workExperiences)
                .measurements(measurementResponse)
                .audios(audios)
                .documents(documents)
                .isPrivate(isPrivate)
                .accessStatus(accessStatus)
                .publicSlug(publicSlug)
                .build();
    }

    public ProfileResponse getProfile(String email) {

        // Find logged-in user
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Find or auto-create profile for this user
        Profile profile = profileRepository.findByUser(user)
                .orElseGet(() -> {
                    Profile newProfile = Profile.builder()
                            .user(user)
                            .about("Welcome to my profile!")
                            .available(true)
                            .openForNewProjects(true)
                            .yearsExperience(0)
                            .projectsCompleted(0)
                            .brandsWorked(0)
                            .magazineFeatures(0)
                            .memberSince(LocalDate.now())
                            .build();
                    return profileRepository.save(newProfile);
                });

        return buildProfileResponse(user, profile);
    }

    @org.springframework.transaction.annotation.Transactional
    public ProfileResponse updateProfile(String email, ProfileUpdateRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Profile profile = profileRepository.findByUser(user)
                .orElseGet(() -> {
                    Profile newProfile = Profile.builder()
                            .user(user)
                            .about("Welcome to my profile!")
                            .available(true)
                            .openForNewProjects(true)
                            .yearsExperience(0)
                            .projectsCompleted(0)
                            .brandsWorked(0)
                            .magazineFeatures(0)
                            .memberSince(LocalDate.now())
                            .build();
                    return profileRepository.save(newProfile);
                });

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getStageName() != null) {
            user.setStageName(request.getStageName().trim());
        }
        if (request.getLocation() != null && !request.getLocation().isBlank()) {
            user.setLocation(request.getLocation().trim());
        }
        if (request.getProfileTypes() != null && !request.getProfileTypes().isEmpty()) {
            if (request.getProfileTypes().contains(ProfileType.OTHER)) {
                String cp = request.getCustomProfession() != null ? request.getCustomProfession().trim() : "";
                if (cp.isBlank() && (user.getCustomProfession() == null || user.getCustomProfession().isBlank())) {
                    throw new org.springframework.web.server.ResponseStatusException(
                            org.springframework.http.HttpStatus.BAD_REQUEST,
                            "Custom profession / craft is required when profession is OTHER");
                }
            }
            if (user.getProfileTypes() == null) {
                user.setProfileTypes(new java.util.HashSet<>(request.getProfileTypes()));
            } else {
                user.getProfileTypes().clear();
                user.getProfileTypes().addAll(request.getProfileTypes());
            }
            if (!request.getProfileTypes().contains(ProfileType.OTHER)) {
                user.setCustomProfession(null);
                profile.setCustomProfession(null);
            }
        }
        if (request.getCustomProfession() != null) {
            String cp = request.getCustomProfession().trim();
            user.setCustomProfession(cp.isBlank() ? null : cp);
            profile.setCustomProfession(cp.isBlank() ? null : cp);
        }
        userRepository.save(user);

        if (request.getAbout() != null) {
            profile.setAbout(request.getAbout().trim());
        }
        if (request.getLanguages() != null) {
            profile.setLanguages(request.getLanguages().trim());
        }
        if (request.getActingLanguages() != null) {
            profile.setActingLanguages(request.getActingLanguages().trim());
        }
        if (request.getTalentCategory() != null) {
            profile.setTalentCategory(request.getTalentCategory().trim());
        }
        if (request.getWorkType() != null) {
            profile.setWorkType(request.getWorkType().trim());
        }
        if (request.getDayRate() != null) {
            profile.setDayRate(request.getDayRate().trim());
        }
        if (request.getProfilePhoto() != null) {
            profile.setProfilePhoto(request.getProfilePhoto());
        }
        if (request.getYearsExperience() != null) {
            profile.setYearsExperience(request.getYearsExperience());
        }
        if (request.getProjectsCompleted() != null) {
            profile.setProjectsCompleted(request.getProjectsCompleted());
        }
        if (request.getBrandsWorked() != null) {
            profile.setBrandsWorked(request.getBrandsWorked());
        }
        if (request.getMagazineFeatures() != null) {
            profile.setMagazineFeatures(request.getMagazineFeatures());
        }
        if (request.getIsPrivate() != null) {
            profile.setIsPrivate(request.getIsPrivate());
        }
        if (request.getSkills() != null) {
            if (profile.getSkills() == null) {
                profile.setSkills(new java.util.HashSet<>(request.getSkills()));
            } else {
                profile.getSkills().clear();
                profile.getSkills().addAll(request.getSkills());
            }
        }
        profileRepository.save(profile);
        broadcastProfileEvent(user.getId(), profile.getIsPrivate(), "PROFILE_UPDATED", null, null, null);

        return buildProfileResponse(user, profile);
    }

    public ProfileResponse uploadProfilePhoto(String email, MultipartFile file) throws IOException {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "User not found"));

        String fileExtension = com.example.bookmystars.util.FileValidationUtil.validateImage(file);

        Path profileUploadDirectory = com.example.bookmystars.util.UploadStorageUtil.getCategoryUploadDir("profile");

        String fileName = "avatar_" + user.getId() + "_" + UUID.randomUUID().toString().substring(0, 8) + fileExtension;
        Path filePath = profileUploadDirectory.resolve(fileName);

        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        Profile profile = profileRepository.findByUser(user)
                .orElseGet(() -> {
                    Profile newProfile = Profile.builder()
                            .user(user)
                            .about("Welcome to my profile!")
                            .available(true)
                            .openForNewProjects(true)
                            .yearsExperience(0)
                            .projectsCompleted(0)
                            .brandsWorked(0)
                            .magazineFeatures(0)
                            .memberSince(LocalDate.now())
                            .build();
                    return profileRepository.save(newProfile);
                });

        String photoUrl = "/uploads/profile/" + fileName;
        profile.setProfilePhoto(photoUrl);
        profileRepository.save(profile);

        // Also save to portfolio table so profile photo appears in the photos section
        Portfolio headshot = Portfolio.builder()
                .user(user)
                .imageUrl(photoUrl)
                .title("Profile Headshot")
                .category("Headshot")
                .createdAt(java.time.LocalDateTime.now())
                .build();
        portfolioRepository.save(headshot);
        broadcastProfileEvent(user.getId(), profile.getIsPrivate(), "PROFILE_UPDATED", null, null, null);

        return buildProfileResponse(user, profile);
    }

    private ProfileResponse buildProfileResponse(User user, Profile profile) {
        String publicSlug = ensurePublicSlug(user, profile);
        return ProfileResponse.builder()
                .id(user.getId())
                .accountType(user.getAccountType())
                .fullName(user.getFullName())
                .stageName(user.getStageName())
                .email(user.getEmail())
                .mobileNumber(user.getMobileNumber())
                .dateOfBirth(user.getDateOfBirth())
                .gender(user.getGender())
                .location(user.getLocation())
                .profileTypes(user.getProfileTypes())
                .referralSource(user.getReferralSource())
                .termsAccepted(user.getTermsAccepted())
                .profilePhoto(profile.getProfilePhoto())
                .about(profile.getAbout())
                .languages(profile.getLanguages())
                .actingLanguages(profile.getActingLanguages())
                .talentCategory(profile.getTalentCategory())
                .workType(profile.getWorkType())
                .dayRate(profile.getDayRate())
                .yearsExperience(profile.getYearsExperience())
                .projectsCompleted(profile.getProjectsCompleted())
                .brandsWorked(profile.getBrandsWorked())
                .magazineFeatures(profile.getMagazineFeatures())
                .available(profile.getAvailable())
                .openForNewProjects(profile.getOpenForNewProjects())
                .nextAvailableFrom(profile.getNextAvailableFrom())
                .memberSince(profile.getMemberSince())
                .idVerified(profile.getIdVerified())
                .phoneVerified(profile.getPhoneVerified())
                .emailVerified(profile.getEmailVerified())
                .isApproved(user.getIsApproved())
                .verificationStatus(user.getVerificationStatus())
                .isPrivate(Boolean.TRUE.equals(profile.getIsPrivate()))
                .customProfession(profile.getCustomProfession() != null ? profile.getCustomProfession() : user.getCustomProfession())
                .primaryProfession(profile.getPrimaryProfession() != null ? profile.getPrimaryProfession() : user.getPrimaryProfession())
                .publicSlug(publicSlug)
                .skills(profile.getSkills() != null ? new java.util.HashSet<>(profile.getSkills()) : java.util.Collections.emptySet())
                .build();
    }

    public ProfileResponse updatePrivacy(String email, Boolean isPrivate) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Profile profile = profileRepository.findByUser(user)
                .orElseGet(() -> Profile.builder()
                        .user(user)
                        .about("Welcome to my profile!")
                        .available(true)
                        .openForNewProjects(true)
                        .yearsExperience(0)
                        .projectsCompleted(0)
                        .brandsWorked(0)
                        .magazineFeatures(0)
                        .memberSince(LocalDate.now())
                        .build());

        profile.setIsPrivate(Boolean.TRUE.equals(isPrivate));
        Profile saved = profileRepository.save(profile);
        broadcastProfileEvent(user.getId(), saved.getIsPrivate(), "PRIVACY_UPDATED", null, null, null);
        return buildProfileResponse(user, saved);
    }

    public ProfileResponse updateAvailability(String email, Boolean available) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Profile profile = profileRepository.findByUser(user)
                .orElseGet(() -> Profile.builder()
                        .user(user)
                        .about("Welcome to my profile!")
                        .available(true)
                        .openForNewProjects(true)
                        .yearsExperience(0)
                        .projectsCompleted(0)
                        .brandsWorked(0)
                        .magazineFeatures(0)
                        .memberSince(user.getCreatedAt() != null ? user.getCreatedAt().toLocalDate() : LocalDate.now())
                        .build());

        boolean isAvail = Boolean.TRUE.equals(available);
        profile.setAvailable(isAvail);
        profile.setOpenForNewProjects(isAvail);
        Profile saved = profileRepository.save(profile);
        broadcastProfileEvent(user.getId(), saved.getIsPrivate(), "PROFILE_UPDATED", null, null, null);
        return buildProfileResponse(user, saved);
    }

    public ProfileAccessRequestDto requestAccessByIdentifier(
            String talentIdentifier,
            ProfileAccessRequestDto requestDto,
            org.springframework.security.core.Authentication authentication) {
        Long talentId = null;
        if (talentIdentifier != null && !talentIdentifier.isBlank()) {
            String trimmed = talentIdentifier.trim();
            java.util.Optional<Profile> bySlug = profileRepository.findByPublicSlugIgnoreCase(trimmed);
            if (bySlug.isPresent() && bySlug.get().getUser() != null) {
                talentId = bySlug.get().getUser().getId();
            } else if (trimmed.matches("^\\d+$")) {
                talentId = Long.parseLong(trimmed);
            }
        }
        if (talentId == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.NOT_FOUND, "Talent not found");
        }
        return requestAccess(talentId, requestDto, authentication);
    }

    public ProfileAccessRequestDto requestAccess(Long talentUserId, ProfileAccessRequestDto requestDto, org.springframework.security.core.Authentication authentication) {
        User talent = userRepository.findById(talentUserId)
                .orElseThrow(() -> new RuntimeException("Talent not found"));

        User requester = null;
        String requesterName = requestDto != null ? requestDto.getRequesterName() : null;
        String requesterEmail = requestDto != null ? requestDto.getRequesterEmail() : null;
        String requesterRole = requestDto != null ? requestDto.getRequesterRole() : "Viewer";
        String requesterMessage = requestDto != null ? requestDto.getRequesterMessage() : null;

        if (authentication != null && authentication.isAuthenticated() && authentication.getName() != null) {
            requester = userRepository.findByEmail(authentication.getName()).orElse(null);
            if (requester != null) {
                if (requesterName == null || requesterName.isBlank()) {
                    requesterName = requester.getFullName();
                }
                if (requesterEmail == null || requesterEmail.isBlank()) {
                    requesterEmail = requester.getEmail();
                }
                if (requesterRole == null || requesterRole.isBlank()) {
                    requesterRole = requester.getAccountType() != null ? requester.getAccountType().name() : "User";
                }
            }
        }

        if (requesterEmail == null || requesterEmail.isBlank()) {
            throw new RuntimeException("Email is required to request profile access");
        }
        if (requesterName == null || requesterName.isBlank()) {
            requesterName = requesterEmail.split("@")[0];
        }

        // Check if existing request exists
        ProfileAccessRequest existing = null;
        if (requester != null) {
            existing = profileAccessRequestRepository.findByTalentAndRequester(talent, requester).orElse(null);
        }
        if (existing == null) {
            existing = profileAccessRequestRepository.findByTalentAndRequesterEmailIgnoreCase(talent, requesterEmail.trim()).orElse(null);
        }

        ProfileAccessRequest toSave;
        if (existing != null) {
            existing.setStatus(AccessRequestStatus.PENDING);
            existing.setRequesterName(requesterName);
            existing.setRequesterRole(requesterRole);
            if (requesterMessage != null) existing.setRequesterMessage(requesterMessage);
            if (requester != null) existing.setRequester(requester);
            toSave = existing;
        } else {
            toSave = ProfileAccessRequest.builder()
                    .talent(talent)
                    .requester(requester)
                    .requesterName(requesterName)
                    .requesterEmail(requesterEmail.trim())
                    .requesterRole(requesterRole)
                    .requesterMessage(requesterMessage)
                    .status(AccessRequestStatus.PENDING)
                    .build();
        }

        ProfileAccessRequest saved = profileAccessRequestRepository.save(toSave);

        return ProfileAccessRequestDto.builder()
                .id(saved.getId())
                .talentId(talent.getId())
                .talentName(talent.getFullName())
                .requesterId(saved.getRequester() != null ? saved.getRequester().getId() : null)
                .requesterName(saved.getRequesterName())
                .requesterEmail(saved.getRequesterEmail())
                .requesterRole(saved.getRequesterRole())
                .requesterMessage(saved.getRequesterMessage())
                .status(saved.getStatus())
                .createdAt(saved.getCreatedAt())
                .build();
    }

    public List<ProfileAccessRequestDto> getAccessRequests(String email) {
        User talent = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return profileAccessRequestRepository.findByTalentOrderByCreatedAtDesc(talent).stream()
                .map(r -> ProfileAccessRequestDto.builder()
                        .id(r.getId())
                        .talentId(talent.getId())
                        .talentName(talent.getFullName())
                        .requesterId(r.getRequester() != null ? r.getRequester().getId() : null)
                        .requesterName(r.getRequesterName())
                        .requesterEmail(r.getRequesterEmail())
                        .requesterRole(r.getRequesterRole())
                        .requesterMessage(r.getRequesterMessage())
                        .status(r.getStatus())
                        .createdAt(r.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    public ProfileAccessRequestDto respondToAccessRequest(String email, Long requestId, boolean approved) {
        User talent = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        ProfileAccessRequest request = profileAccessRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Access request not found"));

        if (!request.getTalent().getId().equals(talent.getId())) {
            throw new RuntimeException("Unauthorized: This access request does not belong to you");
        }

        request.setStatus(approved ? AccessRequestStatus.APPROVED : AccessRequestStatus.REJECTED);
        ProfileAccessRequest updated = profileAccessRequestRepository.save(request);
        Profile talentProfile = profileRepository.findByUser(talent).orElse(null);
        broadcastProfileEvent(
                talent.getId(),
                talentProfile != null ? talentProfile.getIsPrivate() : Boolean.TRUE,
                "ACCESS_REQUEST_UPDATED",
                updated.getRequester() != null ? updated.getRequester().getId() : null,
                updated.getRequesterEmail(),
                updated.getStatus() != null ? updated.getStatus().name() : null
        );

        return ProfileAccessRequestDto.builder()
                .id(updated.getId())
                .talentId(talent.getId())
                .talentName(talent.getFullName())
                .requesterId(updated.getRequester() != null ? updated.getRequester().getId() : null)
                .requesterName(updated.getRequesterName())
                .requesterEmail(updated.getRequesterEmail())
                .requesterRole(updated.getRequesterRole())
                .requesterMessage(updated.getRequesterMessage())
                .status(updated.getStatus())
                .createdAt(updated.getCreatedAt())
                .build();
    }
}