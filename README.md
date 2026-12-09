<div align="center">
  <img src="public/assets/ramsa_logo.png" alt="Project Logo" width="280" />
  <h1>𝓡𝓪𝓶𝓼𝓪 · رمسة</h1>
  <p>
    🏜️ <a href="https://ramsa-uae.ai.studio/"><strong>Step Inside Ramsa · ادخل الرمسة</strong></a>
  </p>
</div>

---

<div align="center">
  <p><strong>Bridging immersive cultural discovery and local commerce so that Al Dhafra’s family-run crafts and business hopefully thrive beyond peak visitor season.</strong></p>
  <p>
    <strong>Team Bright Star💫</strong> · Layal Khalid Bin Suror & Abdullah Khaled Binsuror

    Tatweer Hackathon (Edition 2) · Community Track
  </p>
</div>

---

<details open>
  <summary><h2>✿ Table of Contents</h2></summary>
  


| Section | Focus |
| :--- | :--- |
| [𖦹๋࣭⭑ **The Flaw**](#-the-flaw) | The gap facing traditional souqs and artisans in Al Dhafra |
| [𖦹๋࣭⭑ **The Fix**](#-the-fix) | How Ramsa connects visitors and local makers |
| [𖦹๋࣭⭑ **The Features**](#-the-features) | Core capabilities of the working MVP |
| [𖦹๋࣭⭑ **Who Benefits**](#-who-benefits) | Who benefits from Ramsa and what they gain from it |
| [𖦹๋࣭⭑ **Ramsa vs. Others**](#-ramsa-vs-others) | Existing alternatives and what makes Ramsa different |
| [𖦹๋࣭⭑ **Impact & Sustainability**](#-impact--sustainability) | Measurable value for Al Dhafra and long-term continuity |
| [𖦹๋࣭⭑ **Demo & Pitch Deck**](#-demo--pitch-deck) | 3-minute walkthrough video and 8-slide presentation |
| [𖦹๋࣭⭑ **Local Partnership**](#-local-partnership) | Verified collaboration with Al Dhafra community entities |
[𖦹๋࣭⭑ **Roadmap**](#-roadmap) | Phased milestones from current MVP to wider rollout |
| [𖦹๋࣭⭑ **Built With**](#%EF%B8%8F-built-with) | AI tools, platforms, and architecture behind Ramsa |

</details>

---

## ✿ The Flaw

| | |
| :--- | :--- |
| **Place** | Traditional souqs and heritage craft hubs across the **Al Dhafra** region, where cultural traditions thrive but digital visibility remains low. |
| **People** | Local artisans, weavers (such as **Al-Sadu** makers), and small family-run stalls preserving authentic Emirati crafts. |
| **Problem** | Visitors struggle to discover authentic local makers and heritage routes year-round, while traditional artisans lack accessible, zero-barrier digital tools to reach audiences beyond peak seasonal events. |

> A skilled artisan with generations of heritage craft shouldn't remain invisible to visitors simply because traditional marketplaces lack an accessible digital bridge.

---

## ✿ The Fix

**Ramsa** connects visitors, youth ambassadors, and Al Dhafra's local makers while keeping onboarding effortless for artisans, turning sightseeing into interactive discovery and lasting community connection.

### How Ramsa Works

```mermaid
flowchart LR
    Start(["📱 User Opens<br/>Ramsa"])

    %% Visitor Branch
    Start -->|Visitor| VChoice{"Explore or Scan?"}
    VChoice -->|Scan| VScan["📷 Scans a<br/>Heritage Craft"]
    VScan -->|❌ Unrecognized| VError["🤖 Gemini<br/>Vision Explains<br/>Issue"]
    VScan -->|✓ Recognized| VPage["🏛️ Craft<br/>Discovery &<br/>Mini-Game Page"]

    VChoice -->|Explore| VExplore["🗺️ Browses<br/>Main Crafts & Al<br/>Dhafra<br/>Destinations"]
    VExplore -->|Selects Craft| VPage
    VExplore -->|Saves Route| VSave["📌 Saves<br/>Destinations for<br/>Later"]

    VPage --> VBadge["🏅 Earns<br/>Heritage Badge"]
    VBadge --> VConnect["🤝 Connects<br/>with Verified<br/>Maker /<br/>Newsletter"]

    %% Youth Branch
    Start -->|Youth| YProfile["🌟 Creates Youth<br/>Profile & Picks<br/>Heritage Icon"]
    YProfile --> YTasks["🧭 Completes<br/>Moderated Tasks<br/>& Souq Help"]
    YTasks --> YCoins["🪙 Earns Ramsa<br/>Coins & Climbs<br/>Leaderboard"]
    YCoins --> YReward["🎖️ Redeems for<br/>Volunteer Hours<br/>or Spotlight"]

    %% Maker Branch
    Start -->|Maker| MApply["📝 Maker<br/>Submits Craft /<br/>Business<br/>Application"]
    MApply --> MReview{"✅ Committee<br/>Reviews Request"}
    MReview -->|Approved| MLive["🚀 Business<br/>Goes Live on<br/>Ramsa!"]
    MReview -->|Rejected| MReject["❌ Feedback<br/>Sent & Re-apply<br/>Option"]

    %% Shared Happy Ending
    End((("All Hopefully<br/>Happy +<br/>Enhanced Al<br/>Dhafra<br/>Economy!")))

    VConnect --> End
    VSave --> End
    YReward --> End
    MLive --> End
```
---
