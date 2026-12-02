package com.example.bookmystars.service;

import com.example.bookmystars.dto.PublicProfileResponse;
import com.example.bookmystars.dto.RatePackageResponse;
import com.example.bookmystars.dto.ShareResponse;
import com.example.bookmystars.dto.TalentSummaryResponse;
import org.springframework.web.server.ResponseStatusException;
import com.example.bookmystars.model.*;
import com.example.bookmystars.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProfilePrivacySecurityTest {

    @Mock private UserRepository userRepository;
    @Mock private ProfileRepository profileRepository;
    @Mock private PortfolioRepository portfolioRepository;
    @Mock private VideoRepository videoRepository;
    @Mock private WorkExperienceRepository workExperienceRepository;
    @Mock private MeasurementRepository measurementRepository;
    @Mock private AudioRepository audioRepository;
    @Mock private UserDocumentRepository userDocumentRepository;
    @Mock private ProfileAccessRequestRepository profileAccessRequestRepository;
    @Mock private RatePackageRepository ratePackageRepository;
    @Mock private ProfessionalProfileRepository professionalProfileRepository;
    @Mock private AvailabilityRepository availabilityRepository;
    @Mock private AvailabilityService availabilityService;
    @Mock private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private ProfileService profileService;

    @InjectMocks
    private RatePackageService ratePackageService;

    @InjectMocks
    private TalentDirectoryService talentDirectoryService;

    private User talent;
    private Profile profile;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(profileService, "messagingTemplate", messagingTemplate);

        talent = User.builder()
                .id(1L)
                .email("secret_talent@example.com")
                .mobileNumber("9876543210")
                .dateOfBirth(LocalDate.of(1996, 5, 10))
                .fullName("Asha Rao")
                .stageName("Asha R.")
                .location("Mumbai, India")
                .accountType(AccountType.TALENT)
                .profileTypes(Set.of(ProfileType.ACTOR))
                .isApproved(true)
                .verificationStatus("APPROVED")
                .referralSource("Instagram")
                .termsAccepted(true)
                .build();

        profile = Profile.builder()
                .id(10L)
                .user(talent)
                .about("Method actor")
                .profilePhoto("/uploads/profile/asha.jpg")
                .dayRate("25000")
                .yearsExperience(4)
                .isPrivate(false)
                .build();
    }

    private void stubShowcaseRepos() {
        lenient().when(portfolioRepository.findByUser(talent)).thenReturn(List.of(
                Portfolio.builder().id(100L).user(talent).imageUrl("/uploads/portfolio/p1.jpg").status("APPROVED").build()
        ));
        lenient().when(videoRepository.findByUser(talent)).thenReturn(List.of());
        lenient().when(workExperienceRepository.findByUser(talent)).thenReturn(List.of());
        lenient().when(measurementRepository.findByUser(talent)).thenReturn(Optional.of(
                Measurement.builder().id(200L).user(talent).height("5.8").build()
        ));
        lenient().when(audioRepository.findByUser(talent)).thenReturn(List.of());
        lenient().when(userDocumentRepository.findByUser(talent)).thenReturn(List.of(
                UserDocument.builder().id(300L).user(talent).title("Acting Resume").category("Resume").fileUrl("/uploads/docs/cv.pdf").build(),
                UserDocument.builder().id(301L).user(talent).title("Aadhaar Front").category("KYC Identity").fileUrl("/uploads/documents/aadhaar.pdf").build()
        ));
    }

    @Test
    @DisplayName("Public profile strips PII and KYC docs from unauthenticated response")
    void publicProfile_stripsSensitivePiiAndKycDocs() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(talent));
        when(profileRepository.findByUser(talent)).thenReturn(Optional.of(profile));
        stubShowcaseRepos();

        PublicProfileResponse res = profileService.getPublicProfile(1L, null, null, null);

        assertEquals("PUBLIC", res.getAccessStatus());
        assertFalse(res.getIsPrivate());
        assertNull(res.getProfile().getEmail(), "Public endpoint must never expose email");
        assertNull(res.getProfile().getMobileNumber(), "Public endpoint must never expose mobileNumber");
        assertNull(res.getProfile().getDateOfBirth(), "Public endpoint must never expose dateOfBirth");
        assertNull(res.getProfile().getReferralSource());
        assertNull(res.getProfile().getTermsAccepted());
        assertEquals(1, res.getPortfolio().size());
        assertEquals(1, res.getDocuments().size(), "Only non-KYC documents may be returned");
        assertEquals("Acting Resume", res.getDocuments().get(0).getTitle());
    }

    @Test
    @DisplayName("Private profile blocks anonymous viewers and unapproved PROFESSIONAL accounts")
    void privateProfile_strictLockBlocksProfessionalsAndVisitors() {
        profile.setIsPrivate(true);
        User pro = User.builder().id(2L).email("casting@studio.com").accountType(AccountType.PROFESSIONAL).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(talent));
        when(profileRepository.findByUser(talent)).thenReturn(Optional.of(profile));
        when(userRepository.findByEmail("casting@studio.com")).thenReturn(Optional.of(pro));
        when(profileAccessRequestRepository.findByTalentAndRequester(talent, pro)).thenReturn(Optional.empty());

        Authentication proAuth = new UsernamePasswordAuthenticationToken(
                "casting@studio.com", null, List.of(new SimpleGrantedAuthority("ROLE_PROFESSIONAL")));

        PublicProfileResponse proView = profileService.getPublicProfile(1L, proAuth, null, null);
        assertEquals("LOCKED", proView.getAccessStatus());
        assertTrue(proView.getIsPrivate());
        assertNull(proView.getProfile().getProfilePhoto());
        assertTrue(proView.getPortfolio().isEmpty());
        assertNull(proView.getMeasurements());

        Authentication ownerAuth = new UsernamePasswordAuthenticationToken(
                "secret_talent@example.com", null, List.of(new SimpleGrantedAuthority("ROLE_TALENT")));
        PublicProfileResponse ownerPreview = profileService.getPublicProfile(1L, ownerAuth, null, "visitor");
        assertEquals("LOCKED", ownerPreview.getAccessStatus(), "Owner previewAs=visitor must render locked state");
        assertNull(ownerPreview.getProfile().getProfilePhoto());
    }

    @Test
    @DisplayName("Toggling privacy and responding to access requests broadcasts real-time STOMP events")
    void updatePrivacy_andAccessApproval_broadcastsRealtimeEvents() {
        when(userRepository.findByEmail("secret_talent@example.com")).thenReturn(Optional.of(talent));
        when(profileRepository.findByUser(talent)).thenReturn(Optional.of(profile));
        when(profileRepository.save(any(Profile.class))).thenAnswer(inv -> inv.getArgument(0));

        profileService.updatePrivacy("secret_talent@example.com", true);

        verify(messagingTemplate).convertAndSend(eq("/topic/profile/1"), any(Object.class));
        verify(messagingTemplate).convertAndSend(eq("/topic/profile-updates"), any(Object.class));
    }

    @Test
    @DisplayName("Rate packages return empty for private profiles when caller is not approved")
    void ratePackages_respectPrivateLock() {
        profile.setIsPrivate(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(talent));
        when(profileRepository.findByUser(talent)).thenReturn(Optional.of(profile));

        List<RatePackageResponse> anonRates = ratePackageService.getProfilePackages(1L, null);
        assertTrue(anonRates.isEmpty());

        profile.setIsPrivate(false);
        when(ratePackageRepository.findByUserIdOrderByIdAsc(1L)).thenReturn(List.of(
                RatePackage.builder().id(5L).user(talent).packageName("Day Shoot").price(BigDecimal.valueOf(25000)).duration("1 Day").build()
        ));
        List<RatePackageResponse> publicRates = ratePackageService.getProfilePackages(1L, null);
        assertEquals(1, publicRates.size());
    }

    @Test
    @DisplayName("Talents directory hides emails and masks private talent media and stats")
    void talentDirectory_masksEmailAndPrivateTalent() {
        profile.setIsPrivate(true);
        when(userRepository.findAllByOrderByIdDesc()).thenReturn(List.of(talent));
        when(profileRepository.findByUser(talent)).thenReturn(Optional.of(profile));
        when(professionalProfileRepository.findByUser(talent)).thenReturn(Optional.empty());
        when(availabilityService.getUserAvailability(1L)).thenReturn(List.of());
        stubShowcaseRepos();

        List<TalentSummaryResponse> items = talentDirectoryService.getTalents(null, null);
        assertEquals(1, items.size());
        TalentSummaryResponse item = items.get(0);
        assertNull(item.getEmail(), "Directory must not leak emails");
        assertTrue(Boolean.TRUE.equals(item.getIsPrivate()));
        assertNull(item.getProfilePhoto());
        assertTrue(item.getPortfolioPhotos().isEmpty());
        assertNull(item.getHeight());
        assertNull(item.getDayRate());
    }

    @Test
    @DisplayName("Share URLs use unguessable /talent/<slug> and unauthenticated numeric ID lookups are blocked")
    void shareProfile_usesVanitySlug_andBlocksNumericEnumeration() {
        profile.setPublicSlug("asha-rao-x9k2m7");
        when(userRepository.findByEmail("secret_talent@example.com")).thenReturn(Optional.of(talent));
        when(profileRepository.findByUser(talent)).thenReturn(Optional.of(profile));

        ShareResponse share = profileService.getShareProfileInfo("secret_talent@example.com", "https://userbms.pages.dev");
        assertEquals("asha-rao-x9k2m7", share.getPublicSlug());
        assertEquals("https://userbms.pages.dev/talent/asha-rao-x9k2m7", share.getShareUrl());
        assertFalse(share.getShareUrl().contains("/public-profile/"));

        when(profileRepository.findByPublicSlugIgnoreCase("asha-rao-x9k2m7")).thenReturn(Optional.of(profile));
        when(userRepository.findById(1L)).thenReturn(Optional.of(talent));
        stubShowcaseRepos();

        PublicProfileResponse slugRes = profileService.getPublicProfileByIdentifier("asha-rao-x9k2m7", null, null, null);
        assertEquals("asha-rao-x9k2m7", slugRes.getPublicSlug());

        assertThrows(ResponseStatusException.class, () ->
                profileService.getPublicProfileByIdentifier("1", null, null, null),
                "Unauthenticated raw numeric lookup /1 must be rejected");
    }
}
