# BookMyStars — Technical Module & REST/STOMP API Reference

This supporting documentation catalogs verified backend controllers, STOMP WebSocket destinations, frontend SPAs, and security boundaries across the BookMyStars source repository.

## 1. Backend Controllers (`bmsUserBackend` — 38 Controllers)

| Controller Class | Base Request Mapping | Purpose |
| :--- | :--- | :--- |
| `AuthController` | `/api/auth` | Registration (`/register`) and JWT login (`/login`) with `jwt_token` HttpOnly cookie |
| `UserController` | `/api/users` | Authenticated user details (`GET/PUT /me`) & BCrypt password change (`POST /change-password`) |
| `SettingsController` | `/api/settings` | Unified persistent `UserSettings` preferences (`GET`, `PUT /preferences`, `PUT /account`, `PATCH /privacy`, `/availability`, `POST /change-password`) |
| `ProfileController` | `/api/profile` | Profile CRUD, `/share`, `/public/{identifier}`, `/privacy`, `/availability`, `/access-request/**`, `/photo` |
| `DocumentController` | `/api/profile/documents` | Secure upload, `/view/{id}` Blob streaming, `/public/{identifier}/view/{id}` non-KYC resume streaming, delete |
| `PortfolioController` | `/api/profile/portfolio` | Lookbook photo upload & moderation |
| `VideoController` | `/api/profile/videos` | Showreel MP4/MOV upload & YouTube link entries |
| `AudioController` | `/api/profile/audios` | Voice reel upload & management |
| `MeasurementController` | `/api/profile/measurements` | Physical specs (height, bust, waist, hips, shoe size, hair/eye color) |
| `WorkExperienceController` | `/api/profile/work-experience` | Project credits CRUD with contract/proof attachments |
| `RatePackageController` | `/api/profile/rates` | Editable day-rate packages & custom quotes |
| `AvailabilityController` | `/api/profile/availability` | Talent calendar availability dates & status |
| `ReviewController` | `/api/profile/reviews` | Genuine client reviews |
| `CastingCallController` | `/api/professional/castings` | Casting call CRUD & public listing |
| `CastingApplicationController` | `/api/professional/applications` | Applicant submissions & selection (`APPLIED`, `SHORTLISTED`, `HIRED`, `REJECTED`) |
| `BookingRequestController` | `/api/bookings/requests` | Direct inquiry & booking negotiations |
| `ShortlistController` | `/api/shortlist` | Saved talent shortlists |
| `ContactController` | `/api/contacts` | Contacts directory & connections |
| `ChatController` & `WebSocketChatController` | `/api/chat` & STOMP `/ws`, `/api/ws` | Direct messaging history, presence online/offline, file uploads, `/topic/thread/*`, `/topic/presence`, `/topic/profile/{id}` |
| `ClientController`, `PartnerController`, `ShowcaseController`, `ProfessionalDashboardController` | `/api`, `/api/professional` | Client/Partner profile, showcase works & professional discovery |
| `MarketingPublicController`, `MarketingAdminController` | `/api/marketing`, `/api/admin/marketing` | Cross-portal promotional banners, broadcasts & lead collection |
| `MasterCraftPublicController`, `MasterLanguagePublicController`, `MasterProfessionPublicController`, `MasterSkillPublicController` | `/api/crafts`, `/api/languages`, `/api/professions`, `/api/skills` | Public read endpoints for 125+ professions & master catalogs |
| `AdminAuthController`, `AdminOperationsController`, `AdminStaffController`, `AdminCraftController`, `AdminLanguageController`, `AdminProfessionController`, `AdminSkillController` | `/api/admin/**` | Enterprise Admin authentication, RBAC staff controls (`SUPER_ADMIN`), user approval, cascading deletion, catalog governance |
| `RootHealthController` | `/`, `/api/health` | Cloud container health probes |

## 2. Frontend Applications (`frontend/`)

- **`bmsUserUI` (`userbms.pages.dev`)**: Public Homepage, Auth (`/signin`, `/join`), Dashboard (`/dashboard`), Profile (`/profile`), My Media (`/my-media`), Auditions (`/auditions`), Opportunities (`/opportunities`), Marketing (`/marketing`), Bookings (`/bookings`), Calendar (`/calendar`), Messages (`/messages`), Talent Search (`/talents`), Contacts (`/contacts`), Settings (`/settings`), Vanity Public Profile (`/talent/:identifier`).
- **`bmsClientUI` (`clientbms.pages.dev`)**: Client Brand Branding & Requirements Entry, Casting Calls, Candidate Hiring, Client Workspace & Messages.
- **`bmsPartnerUI` (`partnerbms.pages.dev`)**: Partner Academy Registration Desk, Showcase Works, Collaboration & Messages.
- **`bmsAdminUI` (`adminbms.pages.dev`)**: Executive Operations Console, RBAC Governance, KYC Review, Master Catalogs & Broadcasts.
