<div align="center">
  <img src="public/assets/ramsa_logo.png" alt="Ramsa Logo" width="360" />
  <h1>✿ Ramsa · رمسة: Judges Guide</h1>
  <p><strong>Team Bright Star 💫</strong> · Layal Khalid Bin Suror &amp; Abdullah Khaled Binsuror<br />
  Tatweer Hackathon (Edition 2) · Community Track</p>

  <p>
    <a href="https://ramsa-uae.ai.studio/"><img src="https://img.shields.io/badge/Live%20App-Open-b45309?style=for-the-badge" alt="Live App" /></a>
    <a href="./README.md"><img src="https://img.shields.io/badge/README-Full%20Docs-4c1d95?style=for-the-badge" alt="README" /></a>
    <a href="./proof/demo-and-pitch.md"><img src="https://img.shields.io/badge/Demo%20%26%20Pitch-View-7c4a32?style=for-the-badge" alt="Demo and Pitch" /></a>
    <a href="./proof/partnership.md"><img src="https://img.shields.io/badge/Partner-Khayrat%20Liwa-f4f1ea?style=for-the-badge&labelColor=1f6f4a&color=f4f1ea" alt="Khayrat Liwa Partner" /></a>
    <a href="./proof/testers-feedback.md"><img src="https://img.shields.io/badge/Testers-7%20Users%20%7C%208%20Logs-9e2a2b?style=for-the-badge" alt="Testing Proof" /></a>
  </p>
</div>

> **Quick Note for Judges:** Everything in this guide reflects the live Ramsa build. *Admin/moderator test credentials are shared privately in our hackathon dashboard submission notes (omitted here for security).*

---

<details open>
  <summary><h2>✿ Table of Contents</h2></summary>

| Section | What You Will Find |
| :--- | :--- |
| [𖦹࣭⭑ **1. Local Partnership Proof**](#-1-local-partnership-proof) | Verified Khayrat Liwa approval and proof files |
| [𖦹࣭⭑ **2. Working MVP & Real-User Testing**](#-2-working-mvp--real-user-testing) | 8 tester logs, CSV, and walkthrough deck |
| [𖦹࣭⭑ **3. Step-by-Step Walkthrough**](#-3-step-by-step-walkthrough-how-to-test-ramsa) | 2-minute flow to test every core feature |
| [𖦹࣭⭑ **4. How It Works**](#-4-how-it-works-data-flow--architecture) | Data flow, architecture, and moderation lifecycles |
| [𖦹࣭⭑ **5. Technical Notes**](#-5-technical-notes) | Stack, local setup, license, and live URL |
| [𖦹࣭⭑ **6. Novelty & Why Ramsa Stands Out**](#-6-novelty--why-ramsa-stands-out) | Differentiators table and 110-point rubric fit |
| [𖦹࣭⭑ **7. Use of AI Tools**](#-7-use-of-ai-tools) | How Gemini and Google AI Studio were used |
| [𖦹࣭⭑ **8. What Is Real, Fallback & Limitations**](#-8-what-is-real-fallback--limitations) | 100% real data guarantee, offline fallbacks, and current caveats |

</details>

---

## ✿ 1. Local Partnership Proof

> **Verified Collaboration:** We have documented approval from a real local Al Dhafra business, not an outreach email or letter of intent.

* **Confirmed Partner:** **Khayrat Liwa** (Liwa date producer and local business).
* **Proof:** Explicit confirmation messages and screenshot in [`./proof/partnership.md`](./proof/partnership.md) ([`./proof/ramsa_partnership.png`](./proof/ramsa_partnership.png)).
* **Scope:** Featuring Khayrat Liwa's date products on the Ramsa Al Dhafra marketplace.

## ✿ 2. Working MVP & Real-User Testing

> **Built & Iterated on Real Feedback:** Every improvement since kickoff and Milestone 3 was guided by real people testing the live build and giving documented consent.

* **Testing Proof:** 8 written feedback logs from 7 unique remote testers in [`./proof/testers-feedback.md`](./proof/testers-feedback.md) (raw CSV: [`./proof/testers-feedback.csv`](./proof/testers-feedback.csv)).
* **Walkthrough & Deck:** [`./proof/demo-and-pitch.md`](./proof/demo-and-pitch.md) covers the visitor flow, Youth Ambassador page, and admin/moderation portal.

## ✿ 3. Step-by-Step Walkthrough (How to Test Ramsa)

> **Try It in 2 Minutes:** Follow these six steps to experience every core flow from bilingual discovery to moderation.

1. **Switch Language & Theme:** Open https://ramsa-uae.ai.studio/ and test the **EN / AR** globe toggle (RTL/LTR) plus Liwa Morning / Al Dhafra Night themes.
2. **Explore Map & Audio:** Tap Al Dhafra stops to save local bookmarks, read expanded **Symbolism** and deep-dive craft notes, answer comprehension checks, and play the **24 pre-recorded EN/AR MP3 narrations**.
3. **Scan a Craft:** Open **Scan** to test live recognition and recovery guidance on dark or blurry frames.
4. **Play, Quiz & Unlock:** Try a **Quick Heritage Check** quiz and replayable mini-game to earn badges, unlock milestone rewards, and generate a **name-locked certificate**.
5. **Check Ambassadors:** View Youth Ambassador Q&A, volunteering hours (usable for university applications or certification), Ramsa coins, and direct ambassador contact.
6. **Test Marketplace & Moderation:** Sign up or log in as a seller across devices, submit a listing or product catalog (descriptions, prices, and images), test post-submission editing, direct vendor contact, and open the admin portal using the credentials in our dashboard submission notes.

## ✿ 4. How It Works (Data Flow & Architecture)

> **Simple for Visitors, Structured Behind the Scenes:** Ramsa pairs a bilingual React frontend with Gemini Vision scans, anonymous Firestore telemetry, and a moderated Sheets/Apps Script workflow.

```mermaid
flowchart LR
    subgraph Client["Ramsa Web App (EN/AR RTL & LTR)"]
        UI["React + TypeScript + Vite"]
        MAP["Map, 24 MP3s, Quizzes & Games"]
        SELL["Seller Accounts & Catalogs"]
    end

    subgraph AI_DB["AI & Telemetry"]
        GV["Gemini Vision (@google/genai)"]
        FB["Firebase Cloud Firestore (ramsa-live)"]
    end

    subgraph Ops["Moderation & Offline"]
        GS["Google Sheets + Apps Script Queue"]
        ADM["Admin & Moderation Portal"]
        LS["localStorage & JSON Fallback"]
    end

    UI --> MAP
    UI --> SELL
    UI -->|Live Craft Scans| GV
    UI -->|Anonymous Telemetry| FB
    SELL -->|Submissions & Edits| GS
    GS -->|Review Queue| ADM
    ADM -->|Approved Listings & Q&A| UI
    UI -->|Bookmarks, Badges & Offline Mode| LS
```

* **Discovery & Scan Flow:** Visitors switch EN/AR, explore Al Dhafra stops or scan crafts via Gemini Vision, read symbolism and deep-dive notes, finish comprehension checks and mini-games, and unlock badges, rewards, and certificates.
* **Seller & Direct-Contact Flow:** Sellers sign up or log in across devices, submit listings with product catalogs (descriptions, prices, images), and edit after submission; moderators review in the portal with zero commission and direct vendor contact via the seller's chosen channel.
* **Ambassador Flow:** Youth Ambassadors treat heritage discovery like a game while answering craft Q&A, building volunteering hours for university applications or certification, and tracking Ramsa coins.

## ✿ 5. Technical Notes

> **Easy to Run, Easy to Maintain:** Zero heavy backend infrastructure, so community stewards can moderate directly from Google Sheets or the built-in admin portal.

* **Stack:** React, TypeScript, Vite, Express, Tailwind CSS v4, `@google/genai` (`gemini-4-hydrogen`, `gemini-3.1-flash-lite` fallback), Firebase Cloud Firestore (`ramsa-live`), Google Sheets + Apps Script, `jsPDF`, HTML5 2D Canvas, and 24 pre-recorded EN/AR MP3 narration tracks.
* **State & Persistence:** Live Firestore telemetry and approved records; Google Sheets/Apps Script for submission queues; `localStorage` and local JSON fallbacks for offline resilience.
* **License:** [`./LICENSE`](./LICENSE) (MIT License).
* **Run locally:** `npm install` -> add Gemini/Firebase env vars -> `npm run dev`.
* **Live URL:** https://ramsa-uae.ai.studio/

## ✿ 6. Novelty & Why Ramsa Stands Out

> **More Than a Tourism Directory:** Ramsa turns passive cultural browsing into active games, real youth opportunities, and zero-commission local commerce.

| What Is New | Why It Matters | Where to Verify |
| :--- | :--- | :--- |
| **Gamified Youth Ambassador Opportunities** | Lets ambassadors treat heritage discovery like a game while earning volunteering hours (for university applications or certification) and Ramsa coins through a moderated Q&A loop. | Live app Youth Ambassador flow + [`./proof/demo-and-pitch.md`](./proof/demo-and-pitch.md) |
| **Zero-Commission, No-Middleman Commerce** | Commercial apps take commissions and gatekeep buyers; Ramsa takes 0%, keeps listing simple, and lets visitors contact vendors directly through their chosen channel. | Live Marketplace & Seller Portal + [`./README.md`](./README.md) |
| **Games, Badges & Milestone Rewards** | Pairs replayable mini-games and quizzes with 12-milestone badges, unlockable rewards, and a name-locked certificate. | Live app mini-games & progression |
| **Seller Accounts, Products & Post-Submit Edits** | Lets local makers showcase actual items (prices, descriptions, images), sign in across devices, and edit listings with moderator oversight. | Live Marketplace & Admin Portal + [`./README.md`](./README.md) |
| **Deep Craft Discovery & Audio** | Combines Gemini Vision recovery guidance, symbolism deep dives, comprehension checks, direct ambassador contact, and 24 music-free EN/AR MP3 narrations. | Live Craft Discovery & Scan views |

* **Why It Earns Top Marks Across the 110-Point Rubric:** Most heritage apps stop at static brochures or take a cut like commercial marketplaces. Ramsa pairs a working AI-assisted MVP, genuine Al Dhafra fit, 8 documented tester logs from 7 testers, low-overhead operational sustainability, and verified **Khayrat Liwa** partnership proof in one cohesive package.

## ✿ 7. Use of AI Tools

> **Transparent & Reviewed:** AI assisted engineering, bilingual polish, and in-app scanning, with team review on every change.

* **Google AI Studio & Gemini:** Used for prototyping, UI/architecture iteration, bilingual EN/AR copy refinement, debugging, and powering in-app craft scanning (`@google/genai`).
* **Human Oversight:** All product copy, tester feedback triage, seller/moderation flows, and repository documentation were reviewed by Team Bright Star before committing.

## ✿ 8. What Is Real, Fallback & Limitations

> **100% Real Data, Zero Demo Placeholders:** Everything visible in Ramsa is genuine. All cultural insights, telemetry signals, our featured business (**Khayrat Liwa**, currently our one verified marketplace listing), and every Youth Ambassador on the platform are real people and real records.

* **Live:** Cultural insights, real Youth Ambassadors, our verified featured business (**Khayrat Liwa**), Firestore telemetry, Gemini Vision scanning/moderation, Sheets/Apps Script queue, 24 MP3s, EN/AR toggle, map, quizzes, mini-games, and seller product listings.
* **Offline Fallback Only:** Local JSON if Firestore is unreachable; `localStorage` for saved map bookmarks and visitor badge progress.
* **Current Caveats:** Admin/moderator credentials are withheld from the public repo and shared privately via dashboard submission notes; only one marketplace partner (**Khayrat Liwa**) is live at submission time.
