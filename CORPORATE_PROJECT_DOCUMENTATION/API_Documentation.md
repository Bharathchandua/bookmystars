# BookMyStars (BMS) — Verified REST & WebSocket API Reference

Interactive OpenAPI 3 / Swagger UI documentation is available on running backend services at `/swagger-ui.html` and `/v3/api-docs` (SpringDoc 2.8.5).

All REST error responses use a unified JSON envelope via `@RestControllerAdvice GlobalExceptionHandler` (`ClientResponseBean`: `statusCode`, `status`, `message`, `data`, `error`).

---

## 1. Security & Authentication Summary

| Header / Mechanism | Purpose | Notes |
| :--- | :--- | :--- |
| `Authorization: Bearer <jwt>` | Stateless HMAC-SHA JWT session authentication (JJWT 0.12.6) | Issued by `POST /api/auth/login` & `POST /api/admin/auth/login`; also set in `HttpOnly SameSite=None` cookie `jwt_token`. |
| `/uploads/documents/**` | Locked KYC Document Storage | **Denied** to static handlers; must be accessed via `GET /api/profile/documents/view/{id}` with JWT + owner or `('kyc','view')` RBAC permission. |
| `/ws`, `/api/ws` | STOMP + SockJS Real-Time Broker | Topics: `/topic/thread/{key}`, `/topic/presence`, `/topic/profile/{userId}`, `/topic/settings/{userId}`. |

---

## 2. Complete Extracted Controller & Endpoint Catalog (`bmsUserBackend` — 38 Controllers)

```text
CONTROLLER: AdminAuthController.java | @RequestMapping("/api/admin/auth")
   @PostMapping("/login")
   @GetMapping("/me")
   @PutMapping("/avatar")
CONTROLLER: AdminCraftController.java | @RequestMapping("/api/admin/crafts")
   @GetMapping
   @GetMapping("/library")
   @PostMapping("/bulk-import")
   @PostMapping
   @PatchMapping("/{id}/toggle")
   @DeleteMapping("/{id}")
CONTROLLER: AdminLanguageController.java | @RequestMapping("/api/admin/languages")
   @GetMapping
   @GetMapping("/library")
   @PostMapping("/bulk-import")
   @PostMapping
   @PatchMapping("/{id}/toggle")
   @DeleteMapping("/{id}")
CONTROLLER: AdminOperationsController.java | @RequestMapping("/api/admin")
   @GetMapping("/metrics/overview")
   @GetMapping("/castings")
   @PostMapping("/castings/{id}/approve")
   @PostMapping("/castings/{id}/reject")
   @DeleteMapping("/castings/{id}")
   @GetMapping("/talents/kyc")
   @PostMapping("/talents/{id}/verify")
   @PostMapping("/talents/{id}/unverify")
   @PutMapping("/talents/{id}")
   @DeleteMapping("/users/{id}")
   @DeleteMapping("/talents/{id}")
   @GetMapping("/talent-media/pending")
   @GetMapping("/talent-media/user/{userId}")
   @PutMapping("/talent-media/{mediaType}/{id}/review")
CONTROLLER: AdminProfessionController.java | @RequestMapping("/api/admin/professions")
   @GetMapping
   @GetMapping("/library")
   @PostMapping("/bulk-import")
   @PostMapping
   @PatchMapping("/{id}/toggle")
   @DeleteMapping("/{id}")
CONTROLLER: AdminSkillController.java | @RequestMapping("/api/admin/skills")
   @GetMapping
   @GetMapping("/library")
   @PostMapping("/bulk-import")
   @PostMapping
   @PatchMapping("/{id}/toggle")
   @DeleteMapping("/{id}")
CONTROLLER: AdminStaffController.java | @RequestMapping("/api/admin")
   @GetMapping("/staff")
   @PostMapping("/staff")
   @PutMapping("/staff/{id}")
   @PutMapping("/staff/{id}/role")
   @PutMapping("/staff/{id}/password")
   @PutMapping("/staff/{id}/avatar")
   @PutMapping("/profile/avatar")
   @DeleteMapping("/staff/{id}")
   @GetMapping("/roles")
   @PostMapping("/roles")
   @DeleteMapping("/roles/{id}")
CONTROLLER: AudioController.java | @RequestMapping("/api/profile/audios")
   @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @PostMapping
   @GetMapping
   @DeleteMapping("/{id}")
CONTROLLER: AuthController.java | @RequestMapping("/api/auth")
   @PostMapping("/register")
   @PostMapping("/login")
CONTROLLER: AvailabilityController.java | @RequestMapping("/api/profile/availability")
   @PostMapping
   @GetMapping("/my")
   @GetMapping("/user/{userId}")
   @GetMapping("/user/{userId}/date/{date}")
   @GetMapping("/user/{userId}/available")
   @GetMapping("/user/{userId}/next")
   @PutMapping("/{availabilityId}")
   @DeleteMapping("/{availabilityId}")
   @DeleteMapping("/date/{date}")
CONTROLLER: BookingRequestController.java | @RequestMapping("/api/bookings/requests")
   @PostMapping
   @GetMapping("/incoming")
   @GetMapping("/sent")
   @PutMapping("/{id}/status")
   @DeleteMapping("/{id}")
CONTROLLER: CastingApplicationController.java | @RequestMapping("/api/professional/applications")
   @PostMapping
   @GetMapping("/casting/{castingCallId}")
   @GetMapping("/my")
   @GetMapping("/received")
   @PutMapping("/{id}/status")
   @DeleteMapping("/{id}")
CONTROLLER: CastingCallController.java | @RequestMapping("/api/professional/castings")
   @PostMapping(value = "/upload", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
   @PostMapping
   @GetMapping("/my")
   @GetMapping("/public")
   @GetMapping("/{id}")
   @PutMapping("/{id}")
   @DeleteMapping("/{id}")
CONTROLLER: ChatController.java | @RequestMapping("/api/chat")
   @GetMapping("/my-conversations")
   @GetMapping("/thread/{threadKey}/messages")
   @PutMapping("/thread/{threadKey}/read")
   @PostMapping("/thread/{threadKey}/messages")
   @PostMapping(value = "/thread/{threadKey}/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @GetMapping("/{bookingId}/messages")
   @PostMapping("/{bookingId}/messages")
   @PostMapping("/request/send")
   @PostMapping("/request/{requestId}/respond")
   @GetMapping("/request/status/{targetUserId}")
   @GetMapping("/requests/incoming")
   @GetMapping("/requests/outgoing")
   @PostMapping("/request/{requestId}/cancel")
   @PostMapping("/connection/{targetUserId}/disconnect")
   @PostMapping("/user/{targetUserId}/block")
   @PostMapping("/user/{targetUserId}/unblock")
   @DeleteMapping("/message/{messageId}")
   @PostMapping("/presence/heartbeat")
   @PostMapping("/presence/offline")
   @GetMapping("/presence/status/{targetUserId}")
   @PostMapping("/presence/batch-status")
   @PostMapping("/thread/{threadKey}/typing")
   @GetMapping("/thread/{threadKey}/typing")
CONTROLLER: ClientController.java | @RequestMapping("/api")
   @PostMapping({"/clients/register", "/auth/clients/register", "/auth/client/register"})
   @GetMapping("/clients/profile/me")
   @PutMapping("/clients/profile/me")
   @PostMapping(value = "/clients/profile/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @GetMapping("/admin/clients")
   @GetMapping("/admin/clients/pending-count")
   @PostMapping("/admin/clients/{id}/verify")
   @PostMapping("/admin/clients/{id}/reject")
   @GetMapping("/admin/clients/{id}/profile")
   @PutMapping("/admin/clients/{id}/profile")
   @DeleteMapping("/admin/clients/{id}")
CONTROLLER: ContactController.java | @RequestMapping("/api/contacts")
   @GetMapping("/my")
   @PostMapping("/save/{contactUserId}")
   @DeleteMapping("/{contactUserId}")
   @PostMapping("/{contactUserId}/toggle-star")
   @GetMapping("/check/{contactUserId}")
CONTROLLER: DocumentController.java | @RequestMapping("/api/profile/documents")
   @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @PostMapping
   @GetMapping
   @GetMapping("/view/{id}")
   @GetMapping("/public/{identifier}/view/{id}")
   @DeleteMapping("/{id}")
CONTROLLER: MarketingAdminController.java | @RequestMapping("/api/admin/marketing")
   @GetMapping("/campaigns")
   @PostMapping("/campaigns")
   @PutMapping("/campaigns/{id}")
   @PutMapping("/campaigns/{id}/toggle")
   @DeleteMapping("/campaigns/{id}")
   @GetMapping("/campaigns/{id}/interests")
   @PostMapping(value = "/upload-poster", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
CONTROLLER: MarketingPublicController.java | @RequestMapping("/api/marketing")
   @GetMapping("/feed")
   @PostMapping("/interest")
   @GetMapping("/my-interests")
CONTROLLER: MasterCraftPublicController.java | @RequestMapping("/api/crafts")
   @GetMapping
CONTROLLER: MasterLanguagePublicController.java | @RequestMapping("/api/languages")
   @GetMapping
CONTROLLER: MasterProfessionPublicController.java | @RequestMapping("/api/professions")
   @GetMapping
CONTROLLER: MasterSkillPublicController.java | @RequestMapping("/api/skills")
   @GetMapping
CONTROLLER: MeasurementController.java | @RequestMapping("/api/profile/measurements")
   @PostMapping
   @GetMapping
   @PutMapping
CONTROLLER: PartnerController.java | @RequestMapping("/api")
   @PostMapping({"/partners/register", "/auth/partners/register", "/auth/partner/register"})
   @GetMapping("/partners/profile/me")
   @PutMapping("/partners/profile/me")
   @PostMapping(value = "/partners/profile/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @GetMapping("/admin/partners")
   @GetMapping("/admin/partners/pending-count")
   @PostMapping("/admin/partners/{id}/verify")
   @PostMapping("/admin/partners/{id}/reject")
   @GetMapping("/admin/partners/{id}/profile")
   @PutMapping("/admin/partners/{id}/profile")
   @DeleteMapping("/admin/partners/{id}")
CONTROLLER: PortfolioController.java | @RequestMapping("/api/profile/portfolio")
   @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @PutMapping("/{id}")
   @GetMapping
   @DeleteMapping("/{id}")
CONTROLLER: ProfessionalDashboardController.java | @RequestMapping("/api/professional")
   @GetMapping("/dashboard/stats")
   @GetMapping("/dashboard/profile")
   @PutMapping("/dashboard/profile")
   @GetMapping("/talents")
CONTROLLER: ProfileController.java | @RequestMapping("/api/profile")
   @GetMapping("/share")
   @GetMapping("/public/{identifier}")
   @PatchMapping("/privacy")
   @PatchMapping("/availability")
   @PostMapping("/access-request/{talentIdentifier}")
   @GetMapping("/access-requests")
   @PutMapping("/access-requests/{requestId}/status")
   @GetMapping
   @PutMapping
   @PostMapping(value = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
CONTROLLER: RatePackageController.java | @RequestMapping("/api/profile/rates")
   @PostMapping
   @GetMapping("/user/{identifier}")
   @GetMapping("/my")
   @GetMapping("/{packageId}")
   @PutMapping("/{packageId}")
   @DeleteMapping("/{packageId}")
CONTROLLER: ReviewController.java | @RequestMapping("/api/profile/reviews")
   @PostMapping
   @GetMapping("/{profileUserId}")
   @PutMapping("/{reviewId}")
   @DeleteMapping("/{reviewId}")
CONTROLLER: RootHealthController.java | 
   @GetMapping(value = "/", produces = MediaType.TEXT_HTML_VALUE)
   @GetMapping(value = "/api/health", produces = MediaType.APPLICATION_JSON_VALUE)
CONTROLLER: SettingsController.java | @RequestMapping("/api/settings")
   @GetMapping
   @PutMapping("/preferences")
   @PutMapping("/account")
   @PatchMapping("/privacy")
   @PatchMapping("/availability")
   @PostMapping("/change-password")
CONTROLLER: ShortlistController.java | @RequestMapping("/api/shortlist")
   @GetMapping("/my")
   @GetMapping("/my/details")
   @PostMapping("/{talentId}/toggle")
   @PostMapping("/{talentId}")
   @DeleteMapping("/{talentId}")
CONTROLLER: ShowcaseController.java | @RequestMapping("/api")
   @PostMapping(value = "/showcase/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @PostMapping("/showcase")
   @GetMapping("/showcase/my")
   @DeleteMapping("/showcase/{id}")
   @GetMapping("/public/showcase/{userId}")
   @GetMapping("/public/showcase/company-profile/{userId}")
   @GetMapping("/admin/showcase")
   @PostMapping("/admin/showcase/{id}/approve")
   @PostMapping("/admin/showcase/{id}/reject")
   @DeleteMapping("/admin/showcase/{id}")
CONTROLLER: UserController.java | @RequestMapping("/api/users")
   @GetMapping("/me")
   @PutMapping("/me")
   @PostMapping("/change-password")
CONTROLLER: VideoController.java | @RequestMapping("/api/profile/videos")
   @PostMapping
   @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @PutMapping(value = "/{id}/upload", consumes = "multipart/form-data")
   @GetMapping
   @PutMapping("/{id}")
   @DeleteMapping("/{id}")
CONTROLLER: WebSocketChatController.java | 
   @MessageMapping("/chat.send/{threadKey}")
   @MessageMapping("/chat.typing/{threadKey}")
   @MessageMapping("/chat.seen/{threadKey}")
CONTROLLER: WorkExperienceController.java | @RequestMapping("/api/profile/work-experience")
   @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
   @PostMapping
   @GetMapping
   @PutMapping("/{id}")
   @DeleteMapping("/{id}")
```

---

## 3. Portal Microservice Variations

- **`bmsUserBackend` (`bmsuser.war`):** Full 38-controller suite including `ContactController`, `WebSocketChatController`, and `SettingsController`.
- **`bmsClientBackend` (`bmsclient.war`):** 35 controllers tuned for Client brand onboarding (`/api/clients/**`), casting publication, talent search, shortlisting, and hiring workflows.
- **`bmsPartnerBackend` (`bmspartner.war`):** 35 controllers tuned for Film Academy partner onboarding (`/api/partners/**`), showcase submissions, and collaboration workflows.
- **`bmsAdminBackend` (`bmsadmin.war`):** 35 controllers featuring hierarchical RBAC enforcement (`ROLE_SUPER_ADMIN` strictly required on `/api/admin/staff/**` and `/api/admin/roles/**`, plus `AdminSecurityService` module/action guards across operations, KYC verification, moderation, marketing, and master taxonomies).
