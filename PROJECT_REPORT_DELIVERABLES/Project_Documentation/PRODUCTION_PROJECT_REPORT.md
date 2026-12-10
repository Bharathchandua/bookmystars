# BookMyStars — Production Project Report

**Project Period:** October 14, 2026 – December 3, 2026 (74 Git Commits + Dec 3 Release Hardening)  
**Author / Primary Committer:** Bharathchandua  
**Target Domain:** Entertainment, Casting, Talent Portfolio & Production Bookings Ecosystem  
**Latest Verified Git Commit:** `208be28` (`2026-12-02`) + Working-Tree Release Updates (`2026-12-03`)

---

## 1. Executive Summary

**BookMyStars (BMS)** is a full-stack, multi-portal entertainment and casting ecosystem designed to connect creative talent (actors, models, directors, anchors, crew, and specialists across 125+ professions) with casting clients, brands, production houses, talent/training partners, and platform administrators.

Over the two-month engineering cycle from **October 14, 2026 (`b3d557a`)** to **December 2, 2026 (`208be28`)**, the platform evolved from an initial monolithic prototype into a decoupled **4-portal frontend / 4-microservice Spring Boot backend** architecture deployed behind Cloudflare Pages edge proxies and CloudJiffy application containers backed by PostgreSQL.

### Scale at Delivery (Observed Module Inventory)

| Layer | Module | Verified Codebase Counts |
| :--- | :--- | :--- |
| **Backend API (`bmsuser.war`)** | `bmsUserBackend` | 38 Controllers, 36 Services, 41 JPA Models, 12 Test Classes |
| **Backend API (`bmsclient.war`)** | `bmsClientBackend` | 35 Controllers, 34 Services, 39 JPA Models, 11 Test Classes |
| **Backend API (`bmspartner.war`)** | `bmsPartnerBackend` | 35 Controllers, 34 Services, 39 JPA Models, 11 Test Classes |
| **Backend API (`bmsadmin.war`)** | `bmsAdminBackend` | 35 Controllers, 34 Services, 36 JPA Models, 9 Test Classes |
| **Frontend SPA (`userbms.pages.dev`)** | `bmsUserUI` | 256 Files across 13 feature page directories |
| **Frontend SPA (`clientbms.pages.dev`)** | `bmsClientUI` | 210 Files across 11 feature page directories |
| **Frontend SPA (`partnerbms.pages.dev`)** | `bmsPartnerUI` | 209 Files across 11 feature page directories |
| **Frontend SPA (`adminbms.pages.dev`)** | `bmsAdminUI` | 335 Files across 16 feature page directories |

---

## 2. System Architecture & Edge Delivery

BookMyStars separates each stakeholder persona into an independent frontend SPA and dedicated deployable WAR service while maintaining seamless cross-portal navigation, same-origin API/WebSocket proxying, and real-time synchronization.

```mermaid
flowchart TD
    Users["Talents / Public Visitors"] --> UserUI["bmsUserUI (userbms.pages.dev)"]
    Clients["Brands & Production Houses"] --> ClientUI["bmsClientUI (clientbms.pages.dev)"]
    Partners["Academies & Institutional Partners"] --> PartnerUI["bmsPartnerUI (partnerbms.pages.dev)"]
    Admins["Super Admin & Operations Staff"] --> AdminUI["bmsAdminUI (adminbms.pages.dev)"]

    UserUI --> EdgeWorker["Cloudflare Pages Edge Proxy (_worker.js)"]
    ClientUI --> EdgeWorker
    PartnerUI --> EdgeWorker
    AdminUI --> EdgeWorker

    EdgeWorker -->|"/bmsuser/*, /api/*, /uploads/*"| UserWAR["bmsUserBackend (bmsuser.war)"]
    EdgeWorker -->|"/bmsclient/*"| ClientWAR["bmsClientBackend (bmsclient.war)"]
    EdgeWorker -->|"/bmspartner/*"| PartnerWAR["bmsPartnerBackend (bmspartner.war)"]
    EdgeWorker -->|"/bmsadmin/*"| AdminWAR["bmsAdminBackend (bmsadmin.war)"]
    EdgeWorker -->|"WSS / STOMP Upgrade (/ws, /api/ws)"| UserWAR

    UserWAR --> PG["PostgreSQL Database (sqldb:5432)"]
    ClientWAR --> PG
    PartnerWAR --> PG
    AdminWAR --> PG
```

### Key Architectural Mechanisms

1. **Same-Origin Cloudflare Pages Edge Proxy (`_worker.js`)**:
   - Intercepts `/bmsuser/*`, `/bmsadmin/*`, `/bmsclient/*`, `/bmspartner/*`, `/api/*`, and `/uploads/*` requests on `*.pages.dev` and forwards them to the CloudJiffy upstream origin (`https://bookmystarsproduct.cloudjiffy.net`).
   - Eliminates browser cross-origin preflight overhead and mixed-content restrictions in production.
   - Passes WebSocket `Upgrade: websocket` requests directly through for live STOMP chat and profile sync.
   - Retries transient connection drops and upstream `502`/`503`/`504` responses up to 3 attempts inside the worker, paired with client-side Axios exponential backoff retries for idempotent and authentication requests (`axiosConfig.js`).

2. **Real-Time Communication & Multi-Tab State Synchronization**:
   - **WebSocket / STOMP (`WebSocketConfig.java` & `chatSocket.js`)**: Exposes `/ws` and `/api/ws` (with SockJS fallback) over message broker prefixes `/topic`, `/queue`, `/app`, and `/user`. Drives live messaging (`/topic/thread/*`), online presence (`/topic/presence`), typing indicators (`/app/chat.typing/*`), read receipts (`/app/chat.seen/*`), and real-time Public/Private profile lock broadcasts (`/topic/profile/{userId}` and `/topic/profile-updates`).
   - **Browser Tab Sync (`liveSync.js`)**: Combines `BroadcastChannel("bms_realtime_db_sync")`, `localStorage` pulse fallbacks, window custom events, visibility-change listeners, and background heartbeats so privacy toggles, rates updates, or approval actions reflect across open browser tabs without manual page refresh.

3. **Tab-Isolated Authentication (`sessionApi.js` & `SecurityConfig.java`)**:
   - Stateless Spring Security JWT (`jjwt` `0.12.6`) authentication with Bearer headers and HttpOnly cookie support (`c94e843`).
   - Per-tab `sessionStorage` (`bms_token`, `bms_user`) prevents session collisions when testing or operating multiple portals side by side, while optional `Remember me` (`localStorage`) persists convenience sessions when requested.

---

## 3. Verified Technology Stack

| Layer | Technology & Verified Configuration |
| :--- | :--- |
| **Backend Framework** | Java 17, Spring Boot `4.1.1` (`spring-boot-starter-parent`), WAR packaging for Servlet/CloudJiffy Tomcat deployment |
| **Backend Modules** | `spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `spring-boot-starter-validation`, `spring-boot-starter-websocket` |
| **Auth & Security** | JWT (`io.jsonwebtoken:jjwt-api`, `jjwt-impl`, `jjwt-jackson` `0.12.6`), Role & Permission-based RBAC (`SUPER_ADMIN`, `ADMIN`, `STAFF`), strict CORS origins |
| **API Documentation & Health** | OpenAPI 3 / Swagger UI (`springdoc-openapi-starter-webmvc-ui` `2.8.5` at `/swagger-ui.html`), Spring Boot Actuator (`health,info`) |
| **Database & Persistence** | PostgreSQL (`org.postgresql:postgresql`, `PostgreSQLDialect`), HikariCP connection pooling, multipart uploads (`max-file-size=100MB`, `max-request-size=110MB`) |
| **Frontend Core** | React + Vite (`type: module`), `react-router-dom` `^7.15.1`, `axios` `^1.20.0`, `bootstrap`, `tailwindcss` / `@tailwindcss/postcss` `^4.3.0` |
| **UI, Icons & Real-Time** | `lucide-react`, `bootstrap-icons` `^1.13.1`, `react-icons` `^5.6.0`, `sweetalert2` `^11.26.25`, `react-countup` `^6.5.3`, `@stomp/stompjs` `^7.5.0`, `sockjs-client` `^1.6.1`, `pptxgenjs` `^4.0.1`, `omggif` `^1.0.10` |
| **Build & CI/CD** | Maven Wrapper (`mvnw.cmd`), GitLab CI/CD (`.gitlab-ci.yml` with Node 20 Alpine & Maven 3.9.6 Eclipse Temurin 17 stages) |

---

## 4. Portal & API Feature Inventory

### 4.1 Talent & Public Portal (`bmsUserUI` + `bmsUserBackend`)

`bmsUserBackend` exposes **38 REST & WebSocket controllers** covering the entire talent lifecycle:

- **Authentication & User Core**: `/api/auth`, `/api/users`, `/api/profile` (smart auto-synced About overview computing Projects Completed, Brands Worked, Years Experience, and Features; dynamic age calculation from DOB; online availability toggle).
- **Rich Portfolio & Specifications**:
  - `/api/profile/portfolio` (categorized photo portfolio + lightbox preview)
  - `/api/profile/videos` & `/api/profile/audios` (YouTube embeds, MP4 showreels with custom flex-based `CustomVideoPlayer` control bar across 8 UI playback components, audio reels)
  - `/api/profile/measurements` (Height, Bust, Waist, Hips, Shoe Size, Hair/Eye Color silhouette specs)
  - `/api/profile/work-experience` (Credits CRUD + contract/certificate proof attachments)
  - `/api/profile/rates` (Headline custom rate + editable rate packages: Half Day, Full Day, Campaign, custom packages)
  - `/api/profile/availability`, `/api/profile/reviews`, `/api/profile/documents` (KYC & portfolio documents supporting PDF, DOC/DOCX, PPT/PPTX, TXT, JPG, PNG, WEBP via authenticated Blob preview/download `/api/profile/documents/view/{id}` and public non-KYC `/api/profile/documents/public/{identifier}/view/{id}`)
- **Dedicated Account Settings & Preferences (`/settings` & `/api/settings/**`)**:
  - Persistent `user_settings` PostgreSQL entity (`UserSettings`, `UserSettingsService`, `SettingsController`) storing 7 real-time communication/booking/media preferences, alongside Account & Identity editing (`PUT /api/settings/account`), Privacy & Availability (`PATCH /api/settings/privacy`, `/availability`), Private Access Requests moderation, and BCrypt-verified Password Change (`POST /api/settings/change-password`).
- **Casting, Auditions & Bookings**:
  - `/api/professional/castings`, `/api/professional/applications` (`HIRED` / Selected status mapping fixed in `880b436`), `/api/professional`, `/api/bookings/requests`, `/api/shortlist`, `/api/contacts`.
- **WhatsApp-Style Real-Time Messaging & Media Tools (`/api/chat` + STOMP)**:
  - Live chat threads, online presence & typing indicators, reciprocal connection requests (`233f8fa`).
  - BookMyStars branded wallpaper (`25f4493`), clickable blue URL auto-linking (`#027eb5`), click-to-play YouTube thumbnail cards without eager iframe mounts (`4ea0b16`).
  - Portal-rendered live Camera Capture modal (`CameraCaptureModal` with webcam capture + flip control, `bc9de37`).
  - Interactive Voice Message Recorder with explicit **Start**, **Stop**, **Cancel**, and pre-send `<audio controls>` playback preview (`29151ac`).
- **Shareable Public Profile (`/talent/:slug`) & Privacy Control**:
  - Clean vanity slug routing (`https://userbms.pages.dev/talent/<publicSlug>`), one-click Copy, WhatsApp, Gmail, Outlook Web, and Email App deep links, plus Visitor Preview mode and instant Public/Private switching (`e15e08a`, `208be28`).

### 4.2 Client & Partner Portals (`bmsClientUI` / `bmsPartnerUI` + `bmsClientBackend` / `bmsPartnerBackend`)

- **Dedicated Client Desk (`bmsClientUI`)**: Direct entry into Branding, Requirements, Casting creation, Talent Search, Applicant review, Bookings, Showcase (`/api` showcase controllers), Messages, and Marketing Broadcasts (`339f0c6`, `7780ab3`).
- **Dedicated Partner Desk (`bmsPartnerUI`)**: Direct registration & management desk for academies and institutional partners, Showcase submissions, Talent Search, Bookings, Reciprocal Chat, and Marketing views.
- **Cross-Portal Navigation & Decoupling (`9661876`, `a16d264`, `6013e21`)**: Clean navigation back to the main talent portal alongside independent portal authentication and API routing (`/bmsclient/*`, `/bmspartner/*`).

### 4.3 Enterprise Admin & Operations Portal (`bmsAdminUI` + `bmsAdminBackend`)

- **Granular RBAC & Staff Safety (`AdminStaffController`, `AdminSecurityServiceTest`, `AdminManagementSafetyTest`)**:
  - Hierarchical roles (`SUPER_ADMIN`, `ADMIN`, `STAFF`) with per-module permissions (Castings, KYC, Skills/Master catalogs, Escrow, Staff management).
  - Safeguards preventing non-Super-Admins from privilege escalation, deleting/altering the system `SUPER_ADMIN` role, or demoting/deleting the last active Super Admin.
- **Master Catalog Governance**: CRUD endpoints for `/api/admin/crafts`, `/api/admin/languages`, `/api/admin/professions` (125+ professions added in `3b35410`), and `/api/admin/skills`.
- **KYC & Media Moderation**: Controlled access to `/api/profile/documents` and `/uploads/documents/**` (`DocumentService`), account approval enforcement (`3476f81`), cascading transaction-safe user deletion (`4e78647`), and Super Admin profile/avatar editing (`033e924`).
- **Marketing & Targeted Broadcasts (`6977e39`, `f76628f`)**: Cross-portal campaign creation, lead capture modal, and consistent light `#ffffff` / brand pink `#ee008f` aesthetic.

---

## 5. Chronological Engineering Timeline (Oct 14 – Dec 3, 2026)

| Phase / Dates | Key Milestones & Commit Highlights |
| :--- | :--- |
| **Phase 1: Core Foundation** *(Oct 14 – Oct 27)* | Initial repository setup (`b3d557a`), project documentation (`4e3e624`), dismissible promotions (`a7657e3`), client/partner onboarding desks, Super Admin verification portal, dynamic RBAC, and branded auth (`ab561f4`). |
| **Phase 2: Multi-Backend Modularity & Cloud Proxy** *(Nov 2 – Nov 3)* | Split `bmsUserBackend` & `bmsAdminBackend` (`69b4b25`), reverse proxy setup (`bd92e54`, `3b35410`), strict CORS (`3e6fd6f`), admin approval & 125 professions, HttpOnly JWT cookies (`c94e843`), `DatabaseSchemaFixer` constraint recovery (`5aeee4a`, `c1b07c9`). |
| **Phase 3: Multi-Portal Ecosystem, Presence & CI/CD** *(Nov 16 – Nov 19)* | Production CI/CD pipeline (`.gitlab-ci.yml` in `60272b8`), decoupled 4-portal architecture & WAR naming (`c442001`, `9661876`, `6c18ce1`), Super Admin editing (`033e924`), real-time WebSocket presence & typing indicators (`9a5c141`, `233f8fa`, `342aa19`), removal of mock ratings (`8bd9fec`), and real photo resolution (`a19521d`). |
| **Phase 4: Notifications & Cross-Portal Marketing** *(Nov 26 – Nov 30)* | Notification bell dropdown & sidebar badge dismissal (`0dce5c4`), end-to-end Marketing & Targeted Broadcast system across all 4 portals (`6977e39`, `d0a7448`, `f76628f`). |
| **Phase 5: Production Stabilization, Responsive & Security Hardening** *(Dec 1 – Dec 2)* | Cloudflare Pages `_worker.js` edge proxy & login/502 retries (`26e2053`, `b53fabc`), Editable Rates & Packages (`e273118`, `0c32e79`), `HIRED` audition selection enum fix (`880b436`), WhatsApp-style links, wallpaper, Camera modal & Voice Recorder with Start/Stop/Preview (`25f4493`, `bc9de37`, `4ea0b16`, `29151ac`), 360px/390px zero-overflow mobile responsive overhaul (`bae629e`, `21e6483`, `be378ae`, `4eb833c`, `29151ac`), and strict Public/Private PII/KYC/Directory/Rate protection + real-time WebSocket lock/unlock + unguessable `/talent/<publicSlug>` anti-enumeration (`e15e08a`, `4086187`, `208be28`). |

---

## 6. Security, Privacy & Mobile Responsive Highlights

### 6.1 Profile Privacy & Data Protection Hardening (`e15e08a` – `208be28`)
- **PII & KYC Stripping**: Public showcase responses strip sensitive personal information (email, phone, internal identifiers) and exclude KYC identity documents regardless of public/private mode (`SecurityConfig.java` locks `/uploads/documents/**` to authenticated authorized users/KYC staff and blocks `..` path traversal).
- **Strict Private Lock**: When a talent switches to **Private Profile**, unauthenticated visitors and unapproved professionals receive a locked payload (`isPrivate: true`, `accessStatus: "LOCKED"`, empty portfolio, videos, work experiences, measurements, and locked/masked rates & directory metadata).
- **Anti-Enumeration Vanity Slugs**: Replaced guessable `/public-profile/:id` share links with unguessable `/talent/<publicSlug>` URLs and blocked unauthenticated numeric ID enumeration with `404` responses (`208be28`).
- **Owner Visitor Preview**: Allows profile owners viewing `/talent/<slug>` to toggle **"Preview as Visitor"** cleanly to inspect exactly what external casting directors or locked visitors see.

### 6.2 Mobile Phone Responsive Overhaul (`bae629e` – `29151ac`)
- Eliminated horizontal overflow across `360x800` and `390x844` mobile viewports across Header, Sidebar drawer, Dashboard featured grid (`minmax(min(360px, 100%), 1fr)`), Profile **About** 2x2 stats grid (`.prof-stats-bar` / `.prof-stat-box`), **Opportunities** 2-row wrapping filter controls (`.opp-filter-row`), Bookings, Marketing, Talents, and **Messages** chat header actions & voice recording capsule.

---

## 7. Production Deployment Deliverables

All redundant/duplicate `.zip` archives and `.war` target duplicates were cleaned up on **December 3, 2026** into one centralized, gitignored `deploy/` folder at the repository root:

### Backend WAR Packages (`deploy/backend/`, for CloudJiffy / Tomcat Deployment)
- `deploy/backend/bmsuser.war` (`63.53 MB`, `-Pprod`, `2026-12-03 10:10:17`) -> `/bmsuser`
- `deploy/backend/bmsclient.war` (`62.49 MB`, `-Pprod`, `2026-12-03 10:41:45`) -> `/bmsclient`
- `deploy/backend/bmspartner.war` (`62.49 MB`, `-Pprod`, `2026-12-03 10:42:44`) -> `/bmspartner`
- `deploy/backend/bmsadmin.war` (`62.46 MB`, `-Pprod`, `2026-12-03 10:11:42`) -> `/bmsadmin`
*(Production database default configured via `SPRING_PROFILES_ACTIVE:prod` / env vars `BMS_DB_URL`, `BMS_DB_USERNAME`, `BMS_DB_PASSWORD` in `application.properties`.)*

### Frontend Static + Edge Worker Packages (`deploy/frontend/`, for Cloudflare Pages Upload)
- `deploy/frontend/bmsUserUI.zip` (`36.17 MB`, `2026-12-03 10:42:51`) -> `https://userbms.pages.dev`
- `deploy/frontend/bmsClientUI.zip` (`8.94 MB`, `2026-12-03 10:42:54`) -> `https://clientbms.pages.dev`
- `deploy/frontend/bmsPartnerUI.zip` (`5.51 MB`, `2026-12-03 10:42:56`) -> `https://partnerbms.pages.dev`
- `deploy/frontend/bmsAdminUI.zip` (`4.04 MB`, `2026-12-03 10:42:53`) -> `https://adminbms.pages.dev`

> [!IMPORTANT]
> **Production Sync Note:** Upload the `deploy/backend/*.war` files to CloudJiffy and the `deploy/frontend/*.zip` bundles to Cloudflare Pages so `/api/settings/**`, `/api/profile/documents/public/**`, `/api/users/change-password`, `/talent/<publicSlug>` anti-enumeration links, `CustomVideoPlayer`, and inline document previews run live in production.
