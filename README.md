<div align="center">
  <img src="public/assets/ramsa_logo.png" alt="Ramsa Logo" width="360" />
  <h1>✿ 𝓡𝓪𝓶𝓼𝓪 · رمسة</h1>
  <p><strong>Bridging immersive cultural discovery and local commerce so Al Dhafra's family-run crafts and businesses thrive beyond peak visitor season.</strong></p>
  <p>
    <strong>Team Bright Star 💫</strong> · Layal Khalid Bin Suror &amp; Abdullah Khaled Binsuror<br />
    Tatweer Hackathon (Edition 2) · Community Track
  </p>

  <p>
    <a href="https://ramsa-uae.ai.studio/"><img src="https://img.shields.io/badge/Live%20App-Open-b45309?style=for-the-badge" alt="Live App" /></a>
    <a href="./JUDGES.md"><img src="https://img.shields.io/badge/Judges%20Guide-JUDGES.md-4c1d95?style=for-the-badge" alt="Judges Guide" /></a>
    <a href="./proof/demo-and-pitch.md"><img src="https://img.shields.io/badge/Demo%20%26%20Pitch-View-7c4a32?style=for-the-badge" alt="Demo and Pitch" /></a>
    <a href="./proof/partnership.md"><img src="https://img.shields.io/badge/Partner-Khayrat%20Liwa-f4f1ea?style=for-the-badge&labelColor=1f6f4a&color=f4f1ea" alt="Khayrat Liwa Partner" /></a>
    <a href="./proof/testers-feedback.md"><img src="https://img.shields.io/badge/Testers-7%20Users%20%7C%208%20Logs-9e2a2b?style=for-the-badge" alt="Testing Proof" /></a>
  </p>
</div>

> **Honest Status:** Live bilingual (EN/AR) hackathon build with craft discovery, interactive Al Dhafra map, Youth Ambassador page, built-in admin and moderation portal, and live Firebase sync. All insights, Youth Ambassadors, and our featured business (**Khayrat Liwa**) are 100% real, with zero demo placeholders. Verified partner approval and anonymized testing logs are in `proof/`. *Admin/moderator test credentials are shared privately in our hackathon dashboard submission notes (omitted here for security).*

---

<div align="center">
  <img src="public/assets/ramsa_home.png" alt="Ramsa Homepage Preview" width="800" />
</div>

---

<details open>
  <summary><h2>✿ Table of Contents</h2></summary>

| Section | Focus |
| :--- | :--- |
| [𖦹࣭⭑ **The Flaw**](#-the-flaw) | Visibility gap facing traditional Al Dhafra souqs and artisans |
| [𖦹࣭⭑ **The Fix**](#-the-fix) | How Ramsa connects visitors, Youth Ambassadors, and makers |
| [𖦹࣭⭑ **The Features**](#-the-features) | Core capabilities of the working MVP |
| [𖦹࣭⭑ **Who Benefits**](#-who-benefits) | Value for each community group |
| [𖦹࣭⭑ **Ramsa vs. Others**](#-ramsa-vs-others) | Positioning map and key differences |
| [𖦹࣭⭑ **Impact & Sustainability**](#-impact--sustainability) | Measurable value and low-overhead continuity |
| [𖦹࣭⭑ **Demo & Pitch Deck**](#-demo--pitch-deck) | Walkthrough video and pitch deck PDF |
| [𖦹࣭⭑ **Local Partnership**](#-local-partnership) | Verified collaboration with Khayrat Liwa |
| [𖦹࣭⭑ **Changes Since Milestone 3**](#-changes-since-milestone-3) | Souq fixes, seller accounts, craft deep dives, and clarity updates |
| [𖦹࣭⭑ **Roadmap**](#-roadmap) | Milestones from kickoff to Liwa Demo Day |
| [𖦹࣭⭑ **Built With**](#-built-with) | AI consultation, stack, and data architecture |

</details>

---

## ✿ The Flaw

| | |
| :--- | :--- |
| **Place** | Traditional souqs and heritage hubs across **Al Dhafra**, where cultural traditions thrive but digital visibility remains low. |
| **People** | Local artisans, weavers (such as **Al-Sadu** makers), and family-run stalls preserving authentic Emirati crafts. |
| **Problem** | Visitors struggle to discover authentic local makers year-round, while traditional artisans lack zero-barrier digital tools beyond peak seasonal events. |

> A skilled artisan with generations of heritage craft should not remain invisible simply because traditional marketplaces lack an accessible digital bridge.

---

## ✿ The Fix

**Ramsa** connects visitors with Al Dhafra's crafts and makers while keeping onboarding effortless, turning sightseeing into interactive discovery and lasting community support.

```mermaid
flowchart LR
    Start(["User Opens Ramsa"]) -->|Visitor| V_Split{"Explore or Scan?"}
    Start -->|Youth Ambassadors| YA_Start["Youth Ambassador Portal"]
    Start -->|Maker| M_Apply["Maker Submits Business Application"]

    YA_Start --> YA_QA["Answer Visitor Craft Q&A"]
    YA_Start --> YA_Track["Log Volunteering Hours & Ramsa Coins"]
    YA_Start --> YA_Support["Support Local Sellers & Souq Makers"]

    V_Split -->|Scan| V_Scan["Scans a Heritage Craft"]
    V_Split -->|Explore| V_Exp["Browses Crafts & Al Dhafra Map"]

    V_Exp -->|Saves Route| V_Save["Saves Destinations Locally"]
    V_Exp -->|Selects Craft| V_Page
    V_Scan -->|Recognized| V_Page["Craft Discovery, Quiz & Mini-Game"]
    V_Scan -->|Unrecognized| V_Err["Gemini Vision Guides User"]

    V_Page --> V_Badge["Earns Milestone Badge"] --> V_Connect["Connects with Maker & Youth Ambassadors"]

    YA_QA --> M_Review
    M_Apply --> M_Review{"Admin / Moderator Reviews"}
    M_Review -->|Approved| M_Live["Business & Q&A Go Live on Ramsa"]
    M_Review -->|Rejected| M_Reject["Feedback Sent & Re-apply Option"]

    V_Save --> End(["Everyone is Happy + Thriving Al Dhafra Heritage Economy! (Hopefully)"])
    V_Connect --> End
    M_Live --> End
    YA_Track --> End
    YA_Support --> End
```

---

## ✿ The Features

> **MVP Proof Note:** Live hackathon build verified through real-user testing ([`proof/testers-feedback.md`](./proof/testers-feedback.md)) and Milestone 3 iterations. For a quick 2-minute judge walkthrough, see [`JUDGES.md`](./JUDGES.md).

### 𖦹࣭⭑ Heritage Discovery & Interactive Play
* **Craft Scanning & Gemini Vision Guidance:** Live recognition of UAE crafts with clear recovery guidance on blurry, dark, or unrecognized scans.
* **Symbolism Read More & Quick Heritage Checks:** Expanded cultural symbolism sections paired with short quizzes after each craft discovery flow.
* **Replayable Mini-Games:** Hands-on craft mini-games that can be replayed anytime without losing progress.
* **12-Milestone Badges & Name-Locked Certificate:** Progressive unlocks (custom craft cursors, printable Al Dhafra postcards) leading to a downloadable, shareable certificate with an anti-spam name lock.

### 𖦹࣭⭑ Al Dhafra Map, Ambassadors & Marketplace
* **Interactive Map & Local Bookmarks:** Browse Al Dhafra stops and save destinations locally for offline-friendly planning.
* **Youth Ambassador Page & Moderated Q&A:** Real Youth Ambassadors answer craft questions while tracking volunteering hours (usable for university applications or certification) and Ramsa coins.
* **Direct Vendor Contact & Zero Commission:** Visitors can contact vendors directly through the seller's chosen channel with no middleman fees.
* **Local Marketplace & Admin/Moderation Portal:** Sellers sign in or register across devices, manage product catalogs (descriptions, prices, and images), and edit listings after submission, while the built-in admin and moderation portal reviews updates before publication.

### 𖦹࣭⭑ Live Insights & Accessible UX
* **Real Firebase Telemetry & Craft Popularity Board:** Live, anonymous engagement tracking showing real visits, taps, and scan interest.
* **Bilingual EN/AR Toggle:** Enlarged navbar and globe-icon language switcher across desktop and mobile.
* **Audio Controls:** 24 pre-recorded English and Emirati Arabic MP3 narrations (music-free) with a one-tap mute toggle.
* **Adaptive Themes:** Liwa Morning (light) and Al Dhafra Night (dark) modes with smooth scroll-reveal UI.

---

## ✿ Who Benefits

| Who | What They Gain |
| :--- | :--- |
| **🧭 Visitors & Souq Explorers** | Guided craft scanning, EN/AR MP3 narration, local bookmarks, direct vendor contact, and a privacy-first experience. |
| **🎓 Students & Youth** | Mini-games, Quick Heritage Check quizzes, Youth Ambassador volunteering hours, milestone rewards, and a name-locked certificate. |
| **🧵 Local Makers & Artisans** | Zero-commission listing, product showcases, post-submission editing, moderation verification, and real craft interest insights. |
| **🏜️ Al Dhafra Community** | Year-round visibility beyond peak festival seasons, backed by live engagement signals. |

---

## ✿ Ramsa vs. Others

```mermaid
quadrantChart
    title Where Ramsa Sits in the Al Dhafra Heritage Landscape
    x-axis Low Interactivity & Discovery --> High Interactivity & Discovery
    y-axis Unverified / Generic Content --> Verified & Culturally Grounded
    quadrant-1 Ramsa's Sweet Spot
    quadrant-2 Static Heritage Archives
    quadrant-3 Unmoderated Social Feeds
    quadrant-4 Generic Maps & Directories
    "Generic Map & Travel Apps": [0.42, 0.25]
    "Social Media & Hashtags": [0.68, 0.22]
    "Static Tourism Portals": [0.24, 0.76]
    "Ramsa (Working MVP)": [0.88, 0.88]
```

* **𖦹࣭⭑ Generic Maps & Travel Apps:** Built for broad commercial retail and tourist hotspots; small, traditional Al Dhafra stalls are often unlisted, miscategorized, or buried under commercial chains with zero craft context. Ramsa focuses specifically on Al Dhafra's traditional souqs and heritage makers.
* **𖦹࣭⭑ Static Heritage & Tourism Portals:** Offer one-way, read-only articles with no hands-on engagement, live craft scanning, or an accessible pathway for local artisans to publish and update their businesses. Ramsa turns passive browsing into active exploration through craft scanning with Gemini Vision error recovery, human-paced MP3 narration, Quick Heritage Check quizzes, replayable mini-games, and a 12-milestone badge system ending in a name-locked certificate.
* **𖦹࣭⭑ Social Media & Unmoderated Commerce Feeds:** Fragmented across algorithms, prone to unverified claims or commission fees, and reliant on noisy feeds. Ramsa protects trust through its built-in admin and moderation portal, zero-commission direct vendor contact, and anonymous Firebase telemetry.

---

## ✿ Impact & Sustainability

* **Direct Artisan Visibility:** Gives family-run stalls and traditional makers (such as Al-Sadu weavers and confirmed partner Khayrat Liwa) a verified digital presence without separate websites, paid ads, or commissions.
* **Active Cultural Retention:** Replaces passive reading with craft scanning, Gemini Vision guidance, quizzes, mini-games, and human-paced narration.
* **Low-Overhead Continuity:** Lightweight stack (Google Sheets, Apps Script, and Firebase) easy for community stewards to maintain long after demo day.
* **Ongoing Connection:** Topic-based newsletter opt-ins, locally saved destinations, Youth Ambassador Q&A, and shareable certificates sustain engagement year-round.

---

## ✿ Demo & Pitch Deck

* **𖦹࣭⭑ Walkthrough Video & Pitch Deck PDF:** [`proof/demo-and-pitch.md`](./proof/demo-and-pitch.md) (covers the visitor flow, Youth Ambassador page, and admin/moderation portal).

---

## ✿ Local Partnership

* **Confirmed Partner:** **Khayrat Liwa** (Liwa date producer and local business)
* **Scope:** Featuring Khayrat Liwa's date products on the Ramsa Al Dhafra local marketplace to connect visitors with authentic regional producers beyond peak visitor season.
* **Proof:** [`proof/partnership.md`](./proof/partnership.md) (includes WhatsApp approval screenshot [`proof/ramsa_partnership.png`](./proof/ramsa_partnership.png)).

---

## ✿ Changes Since Milestone 3

* **Marketplace & Seller Management**
  * Fixed issues inside Al-Dhafra Souq to keep browsing and listings reliable.
  * Added product listing support so businesses can showcase actual items with descriptions, prices, and images alongside their business link.
  * Added cross-device business sign-in and sign-up so sellers can manage their accounts from any device.
  * Added post-submission editing for both moderators and sellers to update listings after publishing.
* **Craft Discovery & Youth Ambassadors**
  * Added a deep-dive section inside the craft discovery page.
  * Added comprehension check questions to reinforce learning.
  * Added a direct option to contact Youth Ambassadors from the discovery flow.
  * Added a guardian/parental-acknowledgment checkbox for under-18 users on the Youth Ambassador profile card alongside masked PIN inputs, responsive submission-card button fixes, and archive-fallback/console cleanup.
* **Navigation, Layout & Homepage Clarity**
  * Enlarged the navbars and made the Arabic/English toggle bigger and more prominent.
  * Expanded navigation paths and restructured the layout for a more comprehensive flow.
  * Clarified what is included and excluded directly on the homepage after tester feedback.
* **Tester Feedback & Consent**
  * Applied user feedback from [`proof/testers-feedback.md`](./proof/testers-feedback.md) across the experience.
  * Documented that consent was obtained from all required parties for survey and testing participation.

---

## ✿ Roadmap

```mermaid
flowchart LR
    A["Dec 1 to 10\nKickoff & Check-ins"] --> B["Dec 15\nMilestone 3\nReal Testing"]
    B --> C["Dec 19\nFinal Submission\nMVP & Proof"]
    C --> D["Dec 21 to 26\nJudging & Liwa\nDemo Day"]
```

### 𖦹࣭⭑ Phase 1 & 2 (Dec 1 to Dec 15, 2026)
- [x] **Dec 1:** Build starts; Ramsa scoped for the Community Track around Al Dhafra crafts and souqs.
- [x] **Dec 5 & Dec 10:** Check-ins 1 and 2 completed.
- [x] **Dec 15:** Milestone 3 core shipped and validated with 7 unique remote testers (8 logs in [`proof/testers-feedback.md`](./proof/testers-feedback.md)).

### 𖦹࣭⭑ Phase 3: Final Submission & Liwa Finals (Dec 18 to Dec 26, 2026)
- [x] **Dec 18:** Code finalized, Khayrat Liwa partnership confirmed, and demo/pitch docs prepared.
- [x] **Dec 19:** Final submission on the dashboard (by 23:59 UAE).
- [ ] **Dec 21 to 23:** Track judging and Top 10 Community Track announcement.
- [ ] **Dec 26:** Community Track Demo Day in Liwa (Mezaira'a Wedding Hall).

---

## ✿ Built With

### 𖦹࣭⭑ Primary Development & Consultation
* **Gemini & Google AI Studio:** Used primarily for programming, architecture consultation, debugging, bilingual translation, and powering in-app AI features (`@google/genai`, `gemini-4-hydrogen` with `gemini-3.1-flash-lite` fallback).

### 𖦹࣭⭑ Stack & Integrations
* **Frontend & Styling:** `React`, `TypeScript`, `Vite`, `Express`, `Tailwind CSS v4`, `Plus Jakarta Sans`, `Playfair Display`, `IBM Plex Sans Arabic`, `Amiri`, custom `EN / AR` (`LTR / RTL`) dictionary.
* **Media & Web APIs:** `Lucide React`, custom `Al-Sadu` SVGs, `HTML5 2D Canvas` (postcards, certificates, scan compression), `jsPDF`, `MediaDevices` camera, `localStorage`, and 24 pre-recorded EN/AR MP3 narration tracks.
* **Realtime Data & Moderation:** `Firebase Cloud Firestore` (`ramsa-live`, with local JSON fallback), `Google Sheets`, and `Google Apps Script`.
* **License:** [`./LICENSE`](./LICENSE) (MIT License).
