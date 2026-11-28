# SkillSwap

**An AI-Assisted Peer-to-Peer Skill Exchange & Favor Economy Platform**

SkillSwap is a full-stack web platform that lets students, freelancers, and hobbyists trade skills without spending money. Beyond direct one-to-one bartering, SkillSwap introduces an AI-evaluated **Favor Points** economy, **Proof of Work** verification, a community **Leaderboard**, and an auto-generated **Verified Portfolio**.

Built for **CSC 113 – Computer Programming Lab**, SkillSwap demonstrates C# Object-Oriented Programming (OOP), LINQ, Entity Framework Core, and external LLM API integration within a modern ASP.NET Core + ReactJS architecture.

---

## Key Features

* **User Accounts & Dual-Balance Profiles**
  * Secure registration and login with customizable profiles showcasing **Skills Offered**, **Skills Wanted**, experience level, and bio.
  * **Favor Points (Wallet):** Spendable balance used to request favors from other users.
  * **Reputation Score (Lifetime):** Total points earned across all completed work, ensuring users never lose leaderboard rank when spending Favor Points.
* **Skill Discovery & Marketplace**
  * Searchable and filterable feed of active skill listings by keyword (e.g., *Python*, *UI Design*, *Drawing*) and category (*Programming*, *Design*, *Writing*, *Tutoring*, *Media*).
* **AI-Powered Task Valuation**
  * Proposed swaps and favors are evaluated by an external LLM API, returning an objective **1–10 point score** and a brief complexity rationale.
  * Includes a built-in rule-based fallback (`try/catch`) so the platform remains functional during offline testing or API downtime.
* **Dual Exchange Modes & Anti-Farming Guardrail**
  * **Direct Skill Swap:** Two users perform tasks for each other and each earns the AI-calculated points upon verified completion.
  * **Favor Request (2x Incentive):** Spend Favor Points to request a task without needing a direct skill match. The completing user earns **2x the points spent** upon verification.
  * **Anti-Farming Guardrail:** Caps or restricts the 2x favor bonus for repeated back-and-forth favors between the same pair of accounts.
* **Proof of Work & Mutual Verification**
  * Completing users must submit Proof of Work (e.g., GitHub repo, Figma link, Google Drive, or deliverable preview). Points and Reputation are credited only after the requester confirms completion.
* **Community Leaderboard**
  * Real-time rankings powered by C# LINQ (`OrderByDescending`), displaying top contributors by Reputation Score, completed tasks, and primary skill category.
* **Auto-Generated Verified Portfolio**
  * Every completed exchange with approved Proof of Work is automatically added to the user's public Verified Portfolio tab with project details, AI complexity rating, verification badge, and proof link.

---

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend** | ReactJS (Vite) | Marketplace UI, AI valuation preview, swap/favor modals, Proof of Work submission, Leaderboard, and Verified Portfolio |
| **Backend** | C# / ASP.NET Core Web API (.NET 10) | Layered Controller → Service → DbContext architecture, OOP business logic, point economy, anti-farming validation, and LINQ queries |
| **Database** | SQLite + Entity Framework Core | Lightweight relational storage for local development (easily swappable to PostgreSQL via EF Core) |
| **AI Service** | `HttpClient` + External LLM API | Automated task complexity scoring (1–10) with justifications and rule-based fallback |

---

## Backend Architecture

```text
SkillSwap.Api/
├── Controllers/   # Thin HTTP layer (Auth, Skills, Exchanges, Leaderboard, Portfolio)
├── Data/          # AppDbContext and EF Core SQLite migrations
├── DTOs/          # C# record types for clean request/response payloads
├── Models/        # Core entities (User, Skill, Transaction, AiValuationResult)
└── Services/      # Business logic (AiValuationService, EconomyService)

```

---

## Getting Started

### Prerequisites

* [.NET 10 SDK (LTS)](https://dotnet.microsoft.com/download)
* `dotnet-ef` CLI tool (`dotnet tool install --global dotnet-ef`)
* [Node.js](https://nodejs.org/) (v18+ recommended for the React frontend)

### 1. Backend Setup (`SkillSwap.Api`)

```bash
cd SkillSwap.Api

# Restore dependencies (EF Core SQLite & Design pinned to 10.x for .NET 10)
dotnet restore

# Apply database migrations to generate skillswap.db
dotnet ef database update

# Start the API with hot-reload
dotnet watch run

```

> **Note:** Configure your external LLM API key in `appsettings.Development.json` or via .NET User Secrets. If no key is configured or the API is unreachable, `AiValuationService` automatically uses its rule-based fallback scorer.

### 2. Frontend Setup

```bash
cd client # or your React app directory
npm install
npm run dev

```

The React dev server (default `http://localhost:5173`) is pre-configured in the backend CORS policy.

---

## Development Roadmap

* [x] Project setup, SQLite/EF Core configuration, and User Authentication
* [ ] **Phase 1:** Skill Marketplace CRUD & LINQ search/filter endpoints
* [ ] **Phase 2:** `AiValuationService` with LLM integration and offline fallback
* [ ] **Phase 3:** Exchange Engine (Direct Swaps, Favor Requests, Anti-Farming checks)
* [ ] **Phase 4:** Proof of Work submission & `EconomyService` 2x payout logic
* [ ] **Phase 5:** LINQ-powered Leaderboard & Verified Portfolio endpoints
* [ ] **Phase 6:** ReactJS frontend views & end-to-end integration

---

## Team & Course Information

* **Course:** CSC 113 – Computer Programming Lab
* **Course Instructor:** Ramsha Mashood
* **Lab Instructor:** Muhammad Hamza

**Team Members:**

* **Kazim Abbas** (`02-131262-027`)
* **Muhammad Shayan Saqib** (`02-131262-101`)
* **Dahir Abdinasir** (`02-131242-131`)

```
[cite: 1, 2, 3]
