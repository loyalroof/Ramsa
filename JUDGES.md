<div align="center">
  <img src="public/assets/ramsa_logo.png" alt="Ramsa Logo" width="200" />
  <h1>✿ Ramsa · رمسة — Judges Guide</h1>
  <p><strong>Team Bright Star 💫</strong> · Layal Khalid Bin Suror &amp; Abdullah Khaled Binsuror<br />
  Tatweer Hackathon (Edition 2) · Community Track</p>

  <p>
    <a href="https://ramsa-uae.ai.studio/"><img src="https://img.shields.io/badge/Live%20App-Open-1f6f4a?style=for-the-badge" alt="Live App" /></a>
    <a href="./README.md"><img src="https://img.shields.io/badge/README-Full%20Docs-7c4a32?style=for-the-badge" alt="README" /></a>
    <a href="./proof/demo-and-pitch.md"><img src="https://img.shields.io/badge/Demo%20%26%20Pitch-View-f4f1ea?style=for-the-badge&labelColor=1f6f4a&color=f4f1ea" alt="Demo and Pitch" /></a>
    <a href="./proof/partnership.md"><img src="https://img.shields.io/badge/Partner-Khayrat%20Liwa-9e2a2b?style=for-the-badge" alt="Khayrat Liwa Partner" /></a>
    <a href="./proof/testers-feedback.md"><img src="https://img.shields.io/badge/Testers-7%20Users%20%7C%208%20Logs-1f6f4a?style=for-the-badge" alt="Testing Proof" /></a>
  </p>
</div>

> **Quick Note for Judges:** Everything in this guide reflects the live Ramsa build. *Admin/moderator test credentials are shared privately in our hackathon dashboard submission notes (omitted here for security).*

---

## ✿ 1. Local Partnership Proof

> **Verified Collaboration:** We have documented approval from a real local Al Dhafra business—not an outreach email or letter of intent.

* **Confirmed Partner:** **Khayrat Liwa** (Liwa date producer and local business).
* **Proof:** Explicit confirmation messages and screenshot in [`./proof/partnership.md`](./proof/partnership.md) ([`./proof/ramsa_partnership.png`](./proof/ramsa_partnership.png)).
* **Scope:** Featuring Khayrat Liwa's date products on the Ramsa Al Dhafra marketplace.

## ✿ 2. Working MVP & Real-User Testing

> **Built & Iterated on Real Feedback:** Every improvement between Milestone 2 and Milestone 3 was guided by remote testers trying the live app.

* **Testing Proof:** 8 written feedback logs from 7 unique remote testers in [`./proof/testers-feedback.md`](./proof/testers-feedback.md) (raw CSV: [`./proof/testers-feedback.csv`](./proof/testers-feedback.csv)).
* **Walkthrough & Deck:** [`./proof/demo-and-pitch.md`](./proof/demo-and-pitch.md) covers the visitor flow, Youth Ambassador page, and admin/moderation portal.

## ✿ 3. Step-by-Step Walkthrough (How to Test Ramsa)

> **Try It in 2 Minutes:** Follow these six steps to experience every core flow from bilingual discovery to moderation.

1. **Switch Language & Theme:** Open https://ramsa-uae.ai.studio/ and test the **EN / AR** globe toggle (RTL/LTR) plus Liwa Morning / Al Dhafra Night themes.
2. **Explore Map & Audio:** Tap Al Dhafra stops to save local bookmarks, read expanded **Symbolism** notes, and play the **24 pre-recorded EN/AR MP3 narrations**.
3. **Scan a Craft:** Open **Scan** to test live recognition and recovery guidance on dark or blurry frames.
4. **Play, Quiz & Unlock:** Try a **Quick Heritage Check** quiz and replayable mini-game to earn badges and generate a **name-locked certificate**.
5. **Check Ambassadors & Memory Lane:** View Youth Ambassador Q&A, volunteering hours, and Ramsa coins alongside the family-friendly **Memory Lane**.
6. **Test Marketplace & Moderation:** Submit a listing (phone, WhatsApp, or website) to see it enter the review queue; log into the admin portal using the credentials in our dashboard submission notes.

## ✿ 4. How It Works (Data Flow & Architecture)

> **Lightweight & Real-Time:** A fast frontend paired with Gemini Vision, anonymous Firestore telemetry, and a zero-overhead Sheets/Apps Script moderation queue.

```mermaid
flowchart LR
    V["Visitor / Youth Ambassador / Maker"] --> UI["React + TypeScript + Vite Frontend"]
    UI -->|Live Scans| GV["Gemini Vision (@google/genai)"]
    UI -->|Telemetry & Popularity| FB["Firebase Cloud Firestore (ramsa-live)"]
    UI -->|Submissions & Q&A| GS["Google Sheets + Apps Script & Admin Portal"]
    GS -->|Approved Listings & Stories| UI
```

## ✿ 5. Technical Notes

> **Easy to Run, Easy to Maintain:** Zero heavy backend infrastructure—community stewards can moderate directly from Google Sheets or the built-in admin portal.

* **Stack:** React, TypeScript, Vite, Express, Tailwind CSS v4, `@google/genai` (`gemini-4-hydrogen`, `gemini-3.1-flash-lite` fallback), Firebase Cloud Firestore (`ramsa-live`), Google Sheets + Apps Script, `jsPDF`, HTML5 2D Canvas, and 24 pre-recorded EN/AR MP3 narration tracks.
* **Run locally:** `npm install` -> add Gemini/Firebase env vars -> `npm run dev`.
* **Live URL:** https://ramsa-uae.ai.studio/

## ✿ 6. Novelty

> **More Than a Tourism Directory:** Ramsa turns passive cultural browsing into active, moderated, and privacy-first participation.

* **Youth Ambassador Moderation Loop:** Real ambassadors answer craft Q&A and track hours/Ramsa coins through a moderator queue.
* **Hybrid Memory Lane:** Family stories with likes and zero public live activity feeds.
* **Progression:** 12-milestone badges, custom cursors, postcards, and a name-locked certificate.
* **Audio:** 24 pre-recorded EN/AR MP3 narrations (music-free).

## ✿ 7. What Is Real vs. Fallback

> **100% Real Data — Zero Demo Placeholders:** Everything visible in Ramsa is genuine. All cultural insights, telemetry signals, our featured business (**Khayrat Liwa** — currently our one verified marketplace listing), and every Youth Ambassador on the platform are real people and real records. We only keep local JSON/`localStorage` as an offline safety fallback so the app never breaks if Firestore is unreachable.

* **Live:** Cultural insights, real Youth Ambassadors, our verified featured business (**Khayrat Liwa**), Firestore telemetry, Gemini Vision scanning/moderation, Sheets/Apps Script queue, 24 MP3s, EN/AR toggle, map, quizzes, and mini-games.
* **Offline Fallback Only:** Local JSON if Firestore is unreachable; `localStorage` for saved map bookmarks and visitor badge progress.
