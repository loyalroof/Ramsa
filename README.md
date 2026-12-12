<div align="center">
  <img src="public/assets/ramsa_logo.png" alt="Project Logo" width="420" />
  <h1>𝓡𝓪𝓶𝓼𝓪 · رمسة</h1>
  <p>
    🏜️ <a href="https://ramsa-uae.ai.studio/"><strong>Step Inside Ramsa · ادخل الرمسة</strong></a>
  </p>
</div>

---

<div align="center">
  <p><strong>Bridging immersive cultural discovery and local commerce so that Al Dhafra’s family-run crafts and businesses thrive beyond peak visitor season.</strong></p>
  <p>
    <strong>Team Bright Star💫</strong> · Layal Khalid Bin Suror & Abdullah Khaled Binsuror<br />
    Tatweer Hackathon (Edition 2) · Community Track
  </p>
</div>

---

<div align="center">
  <img src="public/assets/ramsa_homepage.png" alt="Ramsa Home Page Preview" width="850" />
</div>

---

<details open>
  <summary><h2>✿ Table of Contents</h2></summary>

| Section | Focus |
| :--- | :--- |
| [𖦹࣭⭑ **The Flaw**](#-the-flaw) | The gap facing traditional souqs and artisans in Al Dhafra |
| [𖦹࣭⭑ **The Fix**](#-the-fix) | How Ramsa connects visitors, youth ambassadors, and local makers |
| [𖦹࣭⭑ **The Features**](#-the-features) | Core capabilities of the working MVP |
| [𖦹࣭⭑ **Who Benefits**](#-who-benefits) | Who in Al Dhafra gains and what they gain |
| [𖦹࣭⭑ **Ramsa vs. Others**](#-ramsa-vs-others) | Detailed comparison against existing alternatives |
| [𖦹࣭⭑ **Impact & Sustainability**](#-impact--sustainability) | Measurable community value, proof, and long-term continuity |
| [𖦹࣭⭑ **Demo & Pitch Deck**](#-demo--pitch-deck) | Walkthrough video and slide presentation |
| [𖦹࣭⭑ **Local Partnership**](#-local-partnership) | Collaboration with Al Dhafra souqs and makers |
| [𖦹࣭⭑ **Roadmap**](#-roadmap) | Phased milestones from kickoff to Demo Day in Liwa |
| [𖦹࣭⭑ **Built With**](#-built-with) | AI tools, platforms, and architecture behind Ramsa |

</details>

---

## ✿ The Flaw

| | |
| :--- | :--- |
| **Place** | Traditional souqs and heritage craft hubs across the **Al Dhafra** region, where cultural traditions thrive but year-round digital visibility remains low. |
| **People** | Local artisans, weavers (such as **Al-Sadu** makers), family-run stalls, and local youth seeking meaningful roles in preserving and sharing their heritage. |
| **Problem** | Hundreds of thousands of visitors come to Al Dhafra during peak seasons like Liwa Festival, yet most economic value leaves when visitors depart because local makers lack accessible digital storefronts and visitors lack guided ways to discover and buy from them year-round. |

> A skilled artisan with generations of heritage craft shouldn't remain invisible to visitors simply because traditional marketplaces lack an accessible digital bridge.

---

## ✿ The Fix

**Ramsa** connects visitors, youth ambassadors, and Al Dhafra's local makers while keeping onboarding effortless for artisans, turning short seasonal visits into interactive cultural discovery, youth stewardship, and lasting local commerce.

### How Ramsa Works

```mermaid
flowchart LR
    Start(["📱 User Opens Ramsa"]) -->|Visitor| V_Split{"Explore or Scan?"}
    Start -->|Youth| Y_Prof["🌟 Creates Youth Profile & Picks Heritage Icon"]
    Start -->|Maker| M_Apply["📝 Maker Submits Craft / Business Application"]

    V_Split -->|Scan| V_Scan["📷 Scans a Heritage Craft"]
    V_Split -->|Explore| V_Exp["🗺️ Browses Crafts, Souqs & Marketplace"]

    V_Exp -->|Saves Route| V_Save["📌 Saves Destinations for Later"]
    V_Exp -->|Selects Craft| V_Page
    V_Scan -->|✓ Recognized| V_Page["🏛️ Craft Discovery & Mini-Game Page"]
    V_Scan -->|✗ Unrecognized| V_Err["🤖 Gemini Vision Explains Issue"]

    V_Page --> V_Badge["🏅 Earns Heritage Badge"] --> V_Connect["🤝 Connects with Verified Maker / Marketplace"]

    Y_Prof --> Y_Tasks["🧭 Completes Moderated Tasks & Souq Help"]
    Y_Tasks --> Y_Coins["🪙 Earns Ramsa Coins & Climbs Leaderboard"]
    Y_Coins --> Y_Redeem["🎖️ Redeems for 10 Volunteer Hours or Spotlight"]

    M_Apply --> M_Review{"✅ Committee Reviews Request"}
    M_Review -->|Approved| M_Live["🚀 Business Goes Live on Marketplace!"]
    M_Review -->|Rejected| M_Reject["❌ Feedback Sent & Re-apply Option"]

    V_Save --> End(["All Hopefully Happy + Enhanced Al Dhafra Economy!"])
    V_Connect --> End
    Y_Redeem --> End
    M_Live --> End
```

---

## ✿ The Features

> **MVP Proof Note:** Ramsa's workflows (craft scanning with Gemini Vision guidance, the Al Dhafra local marketplace, the moderated Youth Ambassador hub, the 12-milestone badge system, name-locked certificates, Emirati Arabic MP3 narration, Google Sheets + Apps Script maker verification, and live Firebase telemetry) reflect active working implementation rather than static mockups.

### 1๋࣭⭑ *Al Dhafra Local Marketplace*
- **Direct Maker Storefronts:** `Showcases verified family-run craft and heritage businesses across Al Dhafra so visitors can browse authentic regional products and connect directly with sellers.`
- **Post-Festival Continuity:** `Helps family stalls and home-based producers keep reaching buyers and receiving inquiries long after seasonal festivals end.`

### 2๋࣭⭑ *Youth Ambassador Hub & Ramsa Coins*
- **Privacy-Safe Youth Profiles:** `Lets young people in the region create ambassador profiles using non-living heritage icons rather than personal photos, keeping participation safe and culturally grounded.`
- **Souq Help Flow & Moderated Tasks:** `Connects visitors requesting assistance with youth ambassadors through structured, moderated tasks rather than unmoderated open posting.`
- **Ramsa Coins, Leaderboard & Volunteer Recognition:** `Tracks Ramsa Coins earned from verified tasks on a real-time leaderboard, redeemable for spotlight recognition or a certificate recognizing 10 volunteering hours.`

### 3๋࣭⭑ *Heritage Craft Scanning & Gemini Vision Guidance*
- **Live Craft Recognition:** `Lets visitors scan UAE traditional crafts on site or via photo upload to jump straight into their discovery and marketplace flow via AI image recognition.`
- **Smart Vision Error Recovery:** `Uses AI computer vision to diagnose unclear, poorly lit, or unrecognized scans and explain how to adjust rather than leaving the user at a dead end.`

### 4๋࣭⭑ *Replayable Interactive Craft Mini-Games*
- **Hands-On Cultural Play:** `Pairs craft discovery with interactive mini-games built around traditional heritage techniques and craft knowledge.`
- **Unlimited Replayability:** `Allows visitors to replay any unlocked craft mini-game as often as they want without losing existing progress.`

### 5๋࣭⭑ *12-Milestone Badge Progression System*
- **Structured Discovery Tiers:** `Tracks exploration and mini-game completion across 12 progressive milestones, unlocking custom UAE traditional craft cursors, customizable printable Al Dhafra postcards, and an official certificate from the founders of Ramsa.`
- **Collectible Visual Badges:** `Unlocks distinct badges along the way to encourage thorough exploration across multiple crafts and souq entries.`

### 6๋࣭⭑ *Name-Locked Ramsa Certificate & Sharing*
- **Completion Payoff:** `Unlocks an official Ramsa certificate of exploration once all 12 milestones are reached.`
- **Anti-Spam Name Lock:** `Permanently locks the recipient's name field after submission so users cannot repeatedly generate certificates under different names.`
- **Direct Download & Link Sharing:** `Lets earners download their certificate directly or share a link with family, schools, or community networks.`

### 7๋࣭⭑ *Al Dhafra Souq & Craft Exploration*
- **Dual-Entry Discovery:** `Lets visitors browse core crafts and traditional Al Dhafra souq destinations freely, or enter a craft's discovery and mini-game loop directly from the exploration view.`
- **Curated Cultural Context:** `Organizes regional crafts and souq highlights into clear, accessible entries tailored to Al Dhafra.`

### 8๋࣭⭑ *Saved Destinations & Local Device Persistence*
- **Personal Trip Bookmarking:** `Allows visitors to save Al Dhafra spots and sites to visit or revisit while planning or exploring on site.`
- **Offline-Friendly Local Caching:** `Stores saved destinations, unlocked badges, and session progress locally on the user's device so progress persists cleanly across visits.`

### 9๋࣭⭑ *Maker Business Publishing & Onboarding*
- **Low-Friction Artisan Submissions:** `Gives local craftspeople and small souq businesses a straightforward form to apply to be featured on Ramsa without needing technical expertise.`
- **Structured Profile Intake:** `Captures craft specialties, business details, and contact channels in a consistent bilingual format for visitors.`

### 10๋࣭⭑ *Google Sheets & Apps Script Committee Verification*
- **Automated Sheet Routing:** `Connects maker applications to Google Sheets via Google Apps Script for organized queue management.`
- **Transparent Review Outcomes:** `Supports a two-path committee review workflow, publishing approved makers live to the marketplace or issuing constructive rejection feedback with a clear option to re-apply.`

### 11๋࣭⭑ *Live Firebase Activity Telemetry & Insights*
- **Real-Time Event Tracking:** `Connects to Firebase to register genuine user interactions, such as clicks and craft scans, and update an Insights view live.`
- **Aggregated & Anonymous Metrics:** `Displays real platform engagement signals while keeping individual user identities private.`

### 12๋࣭⭑ *Craft Popularity & Interests Board*
- **Most-Tapped & Most-Visited Crafts:** `Highlights which traditional crafts receive the highest visits, card taps, and scan interest so makers and sellers can spot rising demand.`
- **Actionable Signal for Artisans:** `Gives craftspeople and souq sellers practical visibility into what resonates most with visitors, helping them shape stock, storytelling, and offerings.`

### 13๋࣭⭑ *Customizable Topic-Based Newsletter Sign-Up*
- **Opt-In Community Updates:** `Lets visitors subscribe to stay informed about new crafts, verified makers, and Al Dhafra heritage updates.`
- **Granular Preference Control:** `Allows subscribers to select specific update categories they want to receive and opt out of those they do not.`

### 14๋࣭⭑ *Bilingual Arabic & English Interface*
- **Seamless Language Switching:** `Supports both Arabic and English across navigation, craft stories, marketplace listings, and workflows so local artisans and international visitors can use the same platform comfortably.`

### 15๋࣭⭑ *Human-Paced MP3 Audio Narration*
- **Natural Storytelling Voice:** `Replaces synthetic text-to-speech with curated MP3 audio narration for clearer pronunciation and warmer cultural delivery, including Emirati Arabic dialect narration in the discovery section of each craft.`
- **Accessible Listening Option:** `Supports visitors who prefer listening to craft stories while browsing or walking through a souq.`

### 16๋࣭⭑ *Tactile Heritage Foley Audio & Mute Toggle*
- **Subtle Sound Design:** `Incorporates lightweight, heritage-inspired foley sound effects without any music whatsoever.`
- **One-Tap Audio Control:** `Provides an instant toggle to mute or restore sound effects at any moment.`

### 17๋࣭⭑ *Liwa Morning & Al Dhafra Night Modes + Responsive Scroll-Reveal UI*
- **Adaptive Lighting Themes:** `Offers daytime/morning-inspired light mode and low-glare dark mode for comfortable viewing outdoors in bright sunlight or indoors at night.`
- **Cross-Device Responsive Layout:** `Adapts cleanly across phones, tablets, and laptops so Ramsa works smoothly on any screen size.`
- **Scroll-Reveal Polish:** `Uses subtle scroll-reveal animations to give cards and sections a clean, responsive feel without slowing down navigation.`

---

## ✿ Who Benefits

| Who | What They Gain |
| :--- | :--- |
| **🧭 Visitors & Souq Explorers** | <ul><li>**Guided Craft Discovery:** Scan traditional crafts with Gemini Vision error recovery and listen to human-paced MP3 narration in Emirati Arabic or English.</li><li>**Marketplace & Souq Help:** Browse verified Al Dhafra family businesses, request Souq help from Youth Ambassadors, and bookmark favorite spots locally on their device.</li><li>**Privacy-First Experience:** Explore comfortably with zero public live visitor feeds exposing personal activity.</li></ul> |
| **🎓 Youth & Students in Al Dhafra** | <ul><li>**Active Community Role:** Create privacy-safe Youth Ambassador profiles using non-living heritage icons, guide visitors via structured Souq help tasks, and earn **Ramsa Coins** on a live leaderboard.</li><li>**Tangible Recognition:** Redeem earned Ramsa Coins for spotlight recognition or a certificate recognizing **10 volunteering hours**, plus earn a name-locked exploration certificate across 12 milestones.</li></ul> |
| **🧵 Local Makers & Family Businesses** | <ul><li>**Year-Round Marketplace Reach:** List crafts and family businesses through a simple bilingual intake form without needing technical skills or a separate website.</li><li>**Verified Trust & Demand Signals:** Build buyer trust through committee review and use the Craft Popularity Board to see which crafts visitors scan and view most.</li></ul> |
| **🏜️ Al Dhafra Souqs & Community** | <ul><li>**Lasting Local Value:** Turns peak-season visitor traffic into ongoing connections with regional producers, youth stewards, and destinations across Al Dhafra.</li><li>**Measurable Engagement Proof:** Tracks real scans, clicks, and maker interest via live Firebase telemetry while protecting individual privacy.</li></ul> |

---

## ✿ Ramsa vs. Others

> **Did you know?** Ramsa is the **only** Al Dhafra heritage platform that unites live craft scanning with Gemini Vision error recovery, human-paced MP3 narration, replayable mini-games across 12 milestones, an Al Dhafra local marketplace, a moderated Youth Ambassador hub with volunteer-hour rewards, and committee-verified maker onboarding inside one bilingual, privacy-first experience.

### Competitive Positioning Map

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

### Detailed Comparison: Why Existing Alternatives Fall Short & How Ramsa Outperforms Them

| Dimension | Generic Maps & Travel Apps | Static Tourism Portals | Social Media & Open Feeds | **Ramsa (Working MVP)** |
| :--- | :--- | :--- | :--- | :--- |
| **Visibility for Small Makers** | Family stalls are often unlisted or buried behind large commercial chains. | Lists major landmarks only; no self-serve onboarding for home or souq artisans. | Posts disappear quickly in feeds; artisans need constant marketing skill. | **Dedicated Al Dhafra Marketplace** with simple bilingual onboarding and permanent storefront visibility. |
| **Trust & Verification** | Crowdsourced listings with unverified claims or outdated hours. | High editorial trust, but static and disconnected from active sellers. | High spam risk and unverified claims across open posts. | **Google Sheets + Apps Script committee review** with approval, rejection feedback, and re-apply support. |
| **Interactive Heritage Learning** | Static pins and reviews with no craft games or guided discovery loops. | Read-only articles with minimal interaction or progression. | Short clips with no structured learning path or milestones. | **Live craft scanning + Gemini Vision guidance**, **replayable mini-games**, **12 milestones**, **Emirati Arabic MP3 narration**, and a **name-locked certificate**. |
| **Youth & Community Role** | No youth ambassador or structured local volunteer pathway. | No active community task or recognition loop. | Unstructured engagement with no verified service hours. | **Moderated Youth Ambassador hub** with heritage icons, Souq help requests, **Ramsa Coins**, live leaderboard, and **10 volunteering hours** redemption. |
| **Privacy & Real Signals** | Tracks personal locations and public activity feeds. | Often lacks real-time live interaction tracking. | Exposes public feeds and relies on noisy algorithm engagement. | **Zero public live visitor feeds**, privacy-safe youth icons, and **live Firebase telemetry** showing real scans and craft interest in aggregate. |

---

## ✿ Impact & Sustainability

> **Built to Outlast the Hackathon:** Ramsa is designed on lightweight, low-maintenance infrastructure so Al Dhafra community stewards, youth ambassadors, and local artisans can keep using and growing it long after demo day.

### 🏺 Measurable Value for Al Dhafra
- **Year-Round Local Commerce:** Helps family-run stalls and home-based producers across Al Dhafra showcase verified offerings and stay connected with buyers after peak festival seasons end.
- **Youth Stewardship & Real Service:** Gives young people in Al Dhafra a meaningful, moderated role through Souq help tasks, **Ramsa Coins**, leaderboard recognition, and **10 volunteering hours** certificates while keeping profiles safe with non-living heritage icons.
- **Proof Through Live Telemetry:** Uses **live Firebase telemetry** to capture genuine craft scans, taps, and engagement in aggregate, giving organizers and artisans real proof of interest without exposing personal user identities.
- **Hands-On Cultural Retention:** Combines **Gemini Vision craft scanning**, **Emirati Arabic MP3 narration**, **replayable mini-games**, **12-milestone badges**, and **name-locked certificates** so visitors leave with real cultural knowledge and lasting keepsakes.

### 🌿 Long-Term Continuity & Low-Overhead Sustainability
- **Zero-Cost Operational Stack:** Runs on accessible, reliable tools (**Google Sheets + Google Apps Script** for committee maker verification and **Firebase** for real-time sync and telemetry), avoiding costly server overhead or complex admin dashboards.
- **Self-Sustaining Maker & Youth Ecosystem:** Local makers can submit applications anytime and update or re-apply after committee feedback, while Youth Ambassadors continuously support visitors through moderated Souq help tasks.
- **Ongoing Visitor Connection:** **Topic-based newsletter sign-ups**, **locally saved destinations**, and **shareable, name-locked exploration certificates** keep visitors connected to Al Dhafra crafts well beyond a single souq visit.

---

## ✿ Demo & Pitch Deck

> **Submission Target:** `December 19, 2026 [Add when completed]`

| Deliverable | Link / Status | What It Covers |
| :--- | :--- | :--- |
| **Demo Walkthrough** | `[Add when completed]` | `[Add when completed]` |
| **Pitch Deck** | `[Add when completed]` | `[Add when completed]` |

---

## ✿ Local Partnership

### Souqs & Community Groups
`[Add when completed]`

### Makers & Sellers
`[Add when completed]`

---

## ✿ Roadmap

```mermaid
flowchart LR
    A["Dec 1–5\nBuild Kickoff & Check-in 1"] --> B["Dec 10\nCheck-in 2\nPlan & First Work"]
    B --> C["Dec 15\nMilestone 3\nTested Core (2+ Testers)"]
    C --> D["Dec 19\nFinal Submission\nMVP & Proof"]
    D --> E["Dec 21–26\nJudging & Dec 26\nCommunity Demo Day"]
```

### Phase 1: Build Kickoff & Early Check-Ins (Dec 1 – Dec 10, 2026)
- [x] **Dec 1: Build Starts** — Challenges released and Ramsa scoped for the Community Track around Al Dhafra souqs and heritage crafts.
- [x] **Dec 5: Check-in 1 (Team, Track & Problem)** — Confirm team, Community Track registration, and core problem statement on the dashboard.
- [x] **Dec 10: Check-in 2 (Plan & First Piece of Work)** — Submit build plan and initial working progress on the dashboard.

### Phase 2: Pass/Fail Gate — Working Core & Real Testing (By Dec 15, 2026 @ 23:59 UAE)
- [ ] **Dec 15: Milestone 3 (Working Core)** — Complete core craft discovery, scanning/guidance, mini-games, marketplace, Youth Ambassador, and verification flows.
- [ ] **Real-User Validation:** Test the working core with **at least 2 real people** and document feedback/adjustments.

### Phase 3: Final Submission & Liwa Finals (By Dec 19 – Dec 26, 2026)
- [ ] **Dec 19: Final Submission (@ 23:59 UAE)** — Submit complete working MVP, demo walkthrough, pitch deck, and repository proof on the dashboard.
- [ ] **Dec 21–23: Judging & Top 10** — Track judging runs Dec 21–23; Top 10 Community Track teams are announced Dec 23.
- [ ] **Dec 26: Community Track Demo Day (Liwa)** — Present Ramsa live at the Community Track Demo Day in Liwa (Mezaira'a Wedding Hall).

### Phase 4: Post-Hackathon Continuity & Al Dhafra Expansion
- [ ] **Maker Onboarding & Interest Insights:** Onboard local artisans to the marketplace via Google Sheets + Apps Script and review real craft scan/tap/visit interest signals.
- [ ] **Content & Community Growth:** Expand craft entries, Youth Ambassador tasks, MP3 narration, and bilingual polish for ongoing regional use.

---

## ✿ Built With

> **Stack Note:** Built with **Google AI Studio** and **Google Gemini** for both development/consulting and live AI workflows, alongside the active tools and fallback paths in the workspace.

### AI Studio, Gemini & Consulting
- **Google AI Studio:** Used to prototype, iterate, and build the web application.
- **Google Gemini:** Used as an AI collaborator for consulting, planning, and refinement during the build, and integrated into the app (`@google/genai`, `gemini-4-hydrogen` with `gemini-3.1-flash-lite` fallback where configured) for craft image recognition, scan guidance, Youth Ambassador task/help moderation, and bilingual maker translation.

### Frontend, Styling & Bilingual Experience
- **Core App & Tooling:** `React` · `React DOM` · `TypeScript` · `Vite` · `Express` (`Node.js` / `tsx`)
- **Styling & Localization:** `Tailwind CSS v4` *(Liwa Morning light & Al Dhafra Night dark themes + print styles)* · `Plus Jakarta Sans` · `Playfair Display` · `IBM Plex Sans Arabic` · `Amiri` · Custom `EN / AR` (`LTR / RTL`) dictionary
- **Visuals, Canvas & Web APIs:** `Lucide React` · Custom `Al-Sadu` & heritage `SVG` components · Custom craft cursors · `HTML5 2D Canvas` *(postcards, 12/12 cultural certificates, and scanner image compression)* · `jsPDF` · `MediaDevices` camera · `Web Speech` dictation · `Web Share` & `Clipboard` APIs · `localStorage`
- **Audio & Motion:** HTML5 `<audio>` *(26 pre-recorded `EN` / `AR` narration & ambient MP3s)* · `Web Audio API` *(tactile UI sounds & scroll-linked desert breeze)* · CSS keyframe animations & scroll-reveal transitions

### Realtime Data & Automation
- **Firebase Cloud Firestore (`ramsa-live`):** Real-time sync and live telemetry across `ramsa_dashboard`, `ramsa_verified_makers`, `certificates`, and Youth Ambassador leaderboard/task records, backed by local JSON fallback (`data/ramsa-store.json`).
- **Google Sheets & Google Apps Script:** Fetches verified family business rows (`GET`) for the marketplace and routes visitor/maker submissions (`POST`).

---
