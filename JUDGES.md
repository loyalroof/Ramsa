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
2. **Explore the Al Dhafra Map:** Browse the **13 Al Dhafra stops**, filter destinations, and save local bookmarks for offline-friendly trip planning.
3. **Scan or Upload a Craft:** Open **Scan** to scan a craft live or upload an image (including recovery guidance on dark or blurry frames), then scroll down its **discovery page** to learn more, play one of the **24 pre-recorded EN/AR MP3 narrations** (or read the script), and open the **deep dive** to explore the symbolism behind the craft.
4. **Test, Ask & Play to Unlock Rewards:** Take the **heritage test** after reading, send any extra questions to a **Youth Ambassador**, then play the knowledge game and interactive game beyond it to earn **badges**. Redeem badges for **in-app rewards** and eventually a **name-locked certificate**.
5. **Check Ambassadors:** View Youth Ambassador Q&A, volunteering hours (usable for university applications or certification), Ramsa coins, and direct ambassador contact.
6. **Test Marketplace & Moderation:** Sign up or log in as a seller across devices, submit a listing or product catalog (descriptions, prices, and images), test post-submission editing, direct vendor contact, and open the admin portal using the credentials that can be provided when asked from us.

## ✿ 4. How It Works (Data Flow & Architecture)

> **Simple for Visitors, Structured Behind the Scenes:** Ramsa pairs a bilingual React frontend with Gemini Vision scans, anonymous Firestore telemetry, and a moderated Sheets/Apps Script workflow.

```mermaid
flowchart LR
    subgraph Client["Ramsa Web App (EN/AR RTL & LTR)"]
        UI["React + TypeScript + Vite"]
        MAP["13-Stop Al Dhafra Map & Bookmarks"]
        DISC["Craft Discovery (24 MP3s, Script, Deep Dive, Tests & Games)"]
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
    UI --> DISC
    UI --> SELL
    UI -->|Live Craft Scans & Image Uploads| GV
    UI -->|Anonymous Telemetry| FB
    SELL -->|Submissions & Edits| GS
    GS -->|Review Queue| ADM
    ADM -->|Approved Listings & Q&A| UI
    UI -->|Bookmarks, Badges & Offline Mode| LS
```

* **Craft Discovery & Scan Flow:** Visitors scan a craft or upload an image via Gemini Vision, then scroll down its discovery page to play the EN/AR MP3 narration or read the script, explore symbolism in the deep dive, take the heritage test, ask an ambassador any extra questions, play the knowledge and interactive games, and earn badges redeemable for in-app rewards and eventually a certificate.
* **Map & Planning Flow:** Visitors browse and filter the 13 Al Dhafra stops and save local bookmarks directly on the device.
* **Seller & Direct-Contact Flow:** Sellers sign up or log in across devices, submit listings with product catalogs (descriptions, prices, images), and edit after submission; moderators review in the portal with zero commission and direct vendor contact via the seller's chosen channel.
* **Ambassador Flow:** Youth Ambassadors treat heritage discovery like a game while answering craft Q&A, building volunteering hours for university applications or certification, and tracking Ramsa coins.

## ✿ 5. Technical Notes

> **Easy to Run, Easy to Maintain:** Zero heavy backend infrastructure, so community stewards can moderate directly from Google Sheets or the built-in admin portal.

* **Stack:** React, TypeScript, Vite, Express, Tailwind CSS v4, `@google/genai` (`gemini-4-hydrogen`, `gemini-3.1-flash-lite` fallback), Firebase Cloud Firestore (`ramsa-live`), Google Sheets + Apps Script, `jsPDF`, HTML5
