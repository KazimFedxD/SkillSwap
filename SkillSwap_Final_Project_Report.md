## Abstract

SkillSwap is a web platform that lets students and freelancers trade services with each other without money. It supports two modes of trade: a **direct skill swap**, where two parties each do work for the other, and a **favour request**, where one party spends a virtual currency, Favour Points, to commission a task from another. A three-tier economy separates spendable balance from lifetime reputation.

The distinguishing feature is that a large language model sits inside the trading workflow rather than beside it. Every proposal is priced automatically by an AI valuation engine, and every claim of completed work must be accompanied by image evidence that the same engine inspects and scores. Points are released only when the AI score reaches at least 50 percent and both parties confirm. A pair-scoped cap prevents two accounts from inflating their reputation by trading repeatedly with each other, and an escrow mechanism guarantees that Favour Points are never lost when a request is cancelled or declined.

The backend, which is the graded programming component, is written in C# on ASP.NET Core using a layered architecture, dependency injection, interface-driven design, LINQ query composition, and a hand-written JSON persistence layer with atomic writes and backup rotation. It exposes 51 REST endpoints, sends 28 kinds of transactional email, and enforces validation and exception handling in deliberate layers. The interface is a React single-page application.

**Keywords:** ASP.NET Core, C#, object-oriented programming, LINQ, generics, dependency injection, JWT, JSON serialisation, atomic file writes, LLM integration, proof of work, escrow, React, TypeScript.

---

## Table of Contents

[1. Introduction](#1-introduction) · [2. System Analysis and Requirements](#2-system-analysis-and-requirements) · [3. System Design](#3-system-design) · [4. Development Methodology](#4-development-methodology) · [5. Backend Implementation](#5-backend-implementation) · [6. Programming Concepts Used](#6-programming-concepts-used) · [7. File-Handling Implementation](#7-file-handling-implementation) · [8. Input Validation](#8-input-validation) · [9. Exception Handling](#9-exception-handling) · [10. User Interface and Experience Design](#10-user-interface-and-experience-design) · [11. Testing](#11-testing) · [12. Results and Discussion](#12-results-and-discussion) · [13. Conclusion and Future Work](#13-conclusion-and-future-work)

---

# 1. Introduction

## 1.1 Background and Motivation

Students and early-career professionals accumulate skills faster than they accumulate capital. Someone who can build a web front end may need a logo; a designer may need a small automation script; a writer may need a spreadsheet model. In practice these complementary skills are traded informally or not at all, because finding a partner, agreeing a fair price, and trusting that the work will be delivered is slow and uncomfortable.

SkillSwap turns that informal barter into a tracked, verifiable and reputation-bearing transaction. The project was built for CSC 113, Computer Programming Lab, whose syllabus emphasises object-oriented programming, data structures, file handling, validation and exception handling. Those topics map directly onto the problems the platform poses.

## 1.2 Problem Statement

Peer-to-peer skill exchange lacks three things:

1. **A neutral valuation mechanism.** When two people trade work of unequal effort there is no agreed measure of worth, so negotiation stalls.
2. **Trust.** A self-reported claim of completion is not evidence. Without verification, the incentive to work honestly disappears.
3. **An anti-abuse floor.** Any reward multiplier can be exploited by two accounts that trade with each other repeatedly, inflating reputation without adding value.

SkillSwap answers all three with AI valuation, image-based proof of work inspected by AI and confirmed by both parties, and a pair-scoped anti-farming cap.

## 1.3 Objectives

Each objective is verifiable in the delivered system and is re-assessed in Chapter 12.

| # | Objective | Success measure |
|---|---|---|
| O1 | Secure registration and session management | Registration, login, token refresh and role-gated endpoints operational |
| O2 | Publish offered and wanted skills by category | Two listing types, 14 categories, 134 skill records |
| O3 | Searchable, filterable marketplace | Keyword, category, proficiency, listing-type and owner filters composed in LINQ |
| O4 | Direct skill swaps with a full negotiation lifecycle | Offer, counter, accept or reject, complete, verify |
| O5 | Favour requests funded by a spendable currency | Draft, escrow, request, accept or reject, complete, verify |
| O6 | Automatic valuation of every proposed task | Per-item and bonus points from an AI engine, with a deterministic fallback |
| O7 | Verifiable proof of work before points are released | Image-only uploads, signature verification, AI score of at least 50 percent, mutual confirmation |
| O8 | Prevent reputation farming between colluding accounts | Pair-scoped 30-day cap on the reward multiplier |
| O9 | Auditable persistence with no external database | Six JSON files, atomic writes, one-generation backup, start-up integrity checks |
| O10 | Uniform REST API with consistent error semantics | 51 endpoints, one response envelope, typed error categories |

## 1.4 Scope

**In scope.** Accounts and profiles; skill listings; categories; marketplace discovery; exchanges with counter-offers; favours with escrow; AI valuation; AI proof evaluation; reputation, ratings and leaderboard; verified portfolios; transactional email; the REST API; the web client; deployment on Linux behind a TLS-terminating tunnel.

**Out of scope for version one.** Real-money settlement; mobile applications; PDF and external-link proof documents, which are restricted to images; real-time push, since the client polls; multi-tenancy; horizontal scaling.

## 1.5 Glossary

| Term | Meaning in SkillSwap |
|---|---|
| **Skill** | A capability listing, either Offered (the user can do it) or Wanted (the user needs it) |
| **Exchange** | A two-sided trade: the Offeror provides offered items, the Offeree provides requested items |
| **Offeror / Offeree** | The two parties to an exchange. The roles swap in a counter-offer |
| **Favour** | A one-sided request: the Requester pays Favour Points and the Provider delivers |
| **Favour Points** | Spendable balance used to commission favours. Can be spent, refunded or earned |
| **Reputation Score** | Lifetime score. Only ever increases and is never affected by spending |
| **Proof of Work** | Image evidence of completed deliverables, submitted by the delivering party |
| **Escrow** | The requester's points are deducted at submission and held until completion, then refunded if the favour is cancelled or declined |
| **Anti-farming cap** | The reward multiplier is removed after two completed favours between the same pair within 30 days |

---

# 2. System Analysis and Requirements

## 2.1 Stakeholders

| Stakeholder | Interest |
|---|---|
| **Members** | Trade skills, earn points and reputation, build a verified portfolio |
| **Providers** | Convert spare capacity into Favour Points and reputation |
| **Administrators** | Manage the category taxonomy; the only role able to write categories |
| **AI provider** | Supplies valuation and proof-evaluation inference |
| **Mail provider** | Delivers transactional notifications |

## 2.2 Functional Requirements

| Area | Requirements |
|---|---|
| **Identity** | Register with username, email and password; log in and receive an access and refresh token pair; exchange a refresh token for a new pair; restrict category management to administrators; hash and verify passwords |
| **Marketplace** | List skills with keyword, category, proficiency, listing-type and owner filters; find users offering all or any of a set of skills; create, update and delete a listing as its owner; refuse deletion of a skill referenced by an exchange or favour |
| **Exchanges** | Propose a swap with item lists on both sides; value the proposal with AI; allow the offeree to counter, accept or reject and the offeror to cancel; track completion of individual items; require proof images from both sides; score the proof with AI and reject below 50 percent; allow either side to verify or refute; release points scaled by the score once both sides verify |
| **Favours** | Create and edit a draft including a requester bonus; escrow points on submission and refund on cancel or decline; value with AI and apply item and bonus points; provider completes and submits proof, requester verifies; apply the anti-farming cap to the reward |
| **Reputation** | Rank users by reputation, then rating, then review count; filter the leaderboard by category; let a participant review a completed task exactly once; recompute the average rating; build a verified portfolio from completed work; send email for every consequential event |

## 2.3 Non-Functional Requirements

| # | Requirement | How it is met |
|---|---|---|
| N1 | No plaintext passwords | Hashed with a per-user salt; only the hash is stored |
| N2 | Signed, time-limited tokens | HMAC-SHA512, key length enforced at start-up, seven-day refresh expiry |
| N3 | Server-side authorisation everywhere | Role attributes on endpoints; ownership checked in services |
| N4 | No corruption if the process dies mid-write | Temporary file, rename, one-generation backup |
| N5 | A dangling reference is caught at start-up | The data manager throws while rebuilding references |
| N6 | The platform survives an AI outage | Fallback valuation; proof evaluation refuses instead of approving |
| N7 | An email failure never corrupts a transaction | State is persisted first; failures are logged and swallowed |
| N8 | Uniform machine-readable errors | One envelope carrying typed error entries |
| N9 | Uploads are not trusted on declared type | File signature bytes are verified |

The remaining requirements cover responsiveness on small screens, an explicit allowed-origin list, and a health probe with structured logging, all of which are described in Chapters 3 and 10.

## 2.4 Data Model

Seven entity types are persisted. The model is normalised by foreign key on disk and by object reference in memory: a skill stores an owner and a category identifier on disk, but holds live references in memory so a response can project the names directly. Exchanges and favours each own a list of items, and a review points at either an exchange or a favour.

| Entity | Key fields | Invariants |
|---|---|---|
| **User** | Username, email, password hash, bio, reputation, points, rating | Username and email required; rating between 0 and 5; balances never negative |
| **Category** | Name, description, skill count | Name and description required; name unique |
| **Skill** | Name, type, proficiency, owner, category | Name required; proficiency between 1 and 5 |
| **ExchangeItem** | Title, skill, provider, points, completed flag | Title required; points never negative |
| **Exchange** | Title, offeror, offeree, item lists, bonus, status, parent link, verification flags | Parties distinct; at least one item per side |
| **Favour** | Title, requester, provider, items, bonus, status, escrowed total | Parties distinct; at least one requested item |
| **Review** | Target, reviewer, reviewee, rating, comment | Rating between 1 and 5; one review per reviewer per task |

---
# 3. System Design

## 3.1 Architectural Overview

SkillSwap uses a layered three-tier architecture with a strict one-way dependency rule: presentation depends on application, which depends on domain and infrastructure. No controller touches a file or an external service directly.

```text
┌───────────────────────────────────────────────────────────────┐
│  PRESENTATION TIER                                            │
│  React single-page app · 15 routes · dual-balance display     │
└───────────────────────────┬───────────────────────────────────┘
                            │  HTTPS / JSON · bearer token
┌───────────────────────────▼───────────────────────────────────┐
│  API TIER (ASP.NET Core)                                      │
│  Controllers ──► Services ──► Repository                      │
│  7 controllers · 8 services · generic dataset · AI · email    │
└───────┬──────────────────────┬────────────────┬───────────────┘
        │                      │                │
┌───────▼────────┐   ┌─────────▼────────┐  ┌────▼──────────────┐
│ PERSISTENCE    │   │ EXTERNAL         │  │ RUNTIME           │
│ 6 JSON files   │   │ LLM endpoint     │  │ systemd units     │
│ atomic write   │   │ SMTP server      │  │ TLS tunnel        │
│ backup rotation│   │                  │  │ health probe      │
└────────────────┘   └──────────────────┘  └───────────────────┘
```

| Layer | Responsibility | Must not |
|---|---|---|
| **Controller** | Bind HTTP, extract the caller from the token, map exceptions to status codes, shape the response | Contain business rules or touch storage |
| **Service** | Enforce business rules, ownership, state transitions and the point economy | Know about HTTP status codes |
| **Repository** | Load, validate, store and query entities; rebuild references | Apply business policy |
| **Provider** | Talk to the AI endpoint and the mail server | Mutate domain state |

## 3.2 Key Design Decisions

The project keeps a decision log in the repository. Each entry records the decision, the reason, and the alternative that was rejected. The entries that shaped the system are below.

| # | Decision | Reason | Rejected alternative |
|---|---|---|---|
| D1 | Hand-written generic JSON repository instead of a relational database | No external dependency; data stays readable and diffable; full control over atomicity | Entity Framework with SQLite, the original plan |
| D2 | Controller, service, repository layers | Keeps business rules independent of HTTP and substitutable | Logic in controllers, which is faster to write but untestable |
| D3 | Short-lived access token with rotating refresh token | Stateless API; the client never resends the password; a used refresh token is dead | Server sessions, or one long-lived token with no revocation |
| D4 | AI fails open for valuation, fails closed for proof | A pricing outage must not block trading; an inspection outage must never approve unverified work | One policy for both, which is unsafe in one direction and unusable in the other |
| D5 | Proof restricted to images with signature verification | The model can inspect images directly; signature bytes defeat type spoofing | PDF parsing and link scraping, deferred |
| D6 | Persist state before sending email | A mail outage must not roll back a completed transaction | Sending first, or fire-and-forget background work |
| D7 | Anti-farming cap evaluated at verification time | The window must count completed favours only, so a burst of pending requests cannot trigger it | Evaluating at submission, which blocks legitimate requests |
| D8 | One HTTP client with single-flight token refresh | Concurrent 401 responses must not invalidate each other's rotated token | Refreshing per request, which races |
| D9 | API host injected into the page at serve time | The hostname can change without rebuilding; a browser cannot run a stale bundle | A build-time host only |

## 3.3 State Machines

An exchange moves through eight states. A counter-offer creates a new exchange with the parties swapped, linked to its parent.

```text
                 ┌──────────── counter ────────────┐
                 ▼                                 │
       ┌──────────────┐   accept    ┌───────────┐  │  ┌───────────┐
       │   Offered    │────────────▶│  Accepted │  │  │ Countered │
       └──────┬───────┘             └─────┬─────┘  │  └───────────┘
              │ reject                    │ items complete + proof (both sides)
              ▼                           ▼
       ┌──────────────┐        ┌────────────────────┐
       │   Rejected   │        │ PendingVerification│
       └──────────────┘        └─────────┬──────────┘
              │ cancel                   │ both verify
              ▼                           ▼
       ┌──────────────┐  refute   ┌───────────┐
       │   Canceled   │◀─────────▶│  Refuted  │
       └──────────────┘           └───────────┘
                                          │ both verify
                                          ▼
                                   ┌───────────┐
                                   │ Completed │
                                   └───────────┘
```

A favour adds escrow to the same shape: points are deducted when the request leaves Draft and refunded in full if it is cancelled or declined.

```text
┌────────┐  submit (escrow)  ┌───────────┐  accept  ┌──────────┐
│ Draft  │──────────────────▶│ Requested │─────────▶│ Accepted │
└───┬────┘                   └─────┬─────┘          └────┬─────┘
    │ cancel                       │ reject (refund)     │ provider proof
    ▼                              ▼                     ▼
┌──────────┐                 ┌──────────┐      ┌────────────────────┐
│ Canceled │                 │ Rejected │      │ PendingVerification│
└──────────┘                 └──────────┘      └─────────┬──────────┘
      │ cancel                     │ verify / refute     │
      ▼                            ▼                    │
┌──────────┐                 ┌─────────┐                │
│ Canceled │                 │ Refuted │                │
└──────────┘                 └─────────┘                │
                                          │ verify      │
                                          ▼             ▼
                                   ┌───────────┐
                                   │ Completed │
                                   └───────────┘
```

## 3.4 Point Economy

| Quantity | Rule |
|---|---|
| **Item points** | 5 to 50 per item, assigned by the AI from estimated effort |
| **Scope bonus** | 0 to 20 per side, awarded for a clearly scoped request |
| **Proof score** | 0 to 100, of which 50 or more passes |
| **Exchange payout** | Each side receives its own total scaled by the proof score, divided by 100 |
| **Favour payout** | Provider receives the escrowed total scaled by the proof score, times the uplift |
| **Uplift** | 1.5 times points and 2 times reputation on a normal favour; 1 times both once the pair is capped |

A score of zero earns nothing even though the transaction completed, so quality is priced rather than assumed.

## 3.5 API Design

Every response uses one envelope carrying a success flag, a status code, a message, a data payload and a typed error list. The HTTP status and the envelope's status code always agree, so a client can branch on either.

The API is organised into seven controllers plus a health probe. State transitions are named sub-resources, and ownership is never expressed in a route: the caller is resolved from the token and compared against the record inside the service.

| Controller | Endpoints | Access | Responsibility |
|---|---|---|---|
| **Auth** | 5 | Public, bearer, admin | Registration, login, refresh, identity and admin probes |
| **User** | 5 | Public and bearer | Own profile, public profile, portfolio, leaderboard |
| **Skill** | 7 | Public and bearer | Search and filtering, user-by-skill lookup, listing management |
| **Category** | 5 | Public and admin | The taxonomy; every write is administrator-only |
| **Exchange** | 12 | Bearer | Propose, counter, accept, reject, cancel, item toggling, proof, verify, refute |
| **Favour** | 13 | Bearer | Draft, edit, submit with escrow, cancel, accept, reject, items, proof, verify, refute |
| **Review** | 4 | Public and bearer | Create a review; read reviews by user, exchange or favour |

## 3.6 Security Design

| Concern | Control |
|---|---|
| **Passwords** | Hashed with a per-user salt; the hash is the only stored form |
| **Tokens** | Signed with HMAC-SHA512; issuer, audience, lifetime and signature validated on every request; refresh tokens rotate on use |
| **Authorisation** | Role attributes on endpoints; ownership resolved from the token and checked in the service, never from the request body |
| **Existence hiding** | A resource that exists but belongs to another user returns not-found, so transactions cannot be enumerated |
| **Uploads** | Count, size and type limits, then signature bytes verified against the allowed formats |
| **Privacy** | Public profiles never carry an email address |
| **Transport** | The API binds to loopback behind a TLS-terminating tunnel |

## 3.7 AI Integration Design

A service hands the AI component a typed request object and receives a normalised result back. The component selects the prompt, builds the payload, attaches any images, calls the endpoint, cleans the output and normalises the values.

One system prompt exists per request type, keyed by the request class name, so a new AI workflow needs a new request class and a prompt, not a change to the transport. Model output is treated as untrusted: reasoning blocks and markup fences are stripped, the first complete JSON object is located by a scanner that respects string escaping, and every numeric result is clamped into range before it can affect the economy.

---
# 4. Development Methodology

## 4.1 Approach

The project followed an **iterative, feature-driven** process rather than a single up-front specification. Work proceeded in vertical slices, each delivering one working capability end to end: identity, then the marketplace, then the exchange lifecycle, then the favour economy, then AI integration, then notifications, then the interface. Each slice was usable before the next began, so the system was always demonstrable. Deployment and verification followed, as described in Chapters 12 and 11.

## 4.2 Phases

| Phase | Outcome |
|---|---|
| **Domain and storage** | Seven entities, the generic repository, atomic writes and start-up integrity checks |
| **Identity** | Registration, login, signed tokens, refresh rotation, role claims |
| **Marketplace** | Categories, skill listings, composed search filters, user-by-skill lookup |
| **Exchange lifecycle** | Proposal, counter-offer, item tracking, proof, verification, refutation, payout |
| **Favour economy** | Drafts, escrow, refunds, bonus clamping, the anti-farming cap |
| **AI integration** | Valuation and proof evaluation, output cleaning, clamping, retry, dual failure policy |
| **Notifications** | 28 templates, deep links, failure isolation |
| **Interface** | The React client, the design system and the responsive workspaces |

## 4.3 Tools and Practice

| Area | Choice |
|---|---|
| Backend | C# on ASP.NET Core, nullable reference types enabled |
| Frontend | React with TypeScript in strict mode, Vite, Tailwind, TanStack Query, Axios |
| Version control | Git, 51 commits over 24 days, one remote repository |
| Decision record | Twelve architecture decision records kept in the repository |
| Build and run | Two services managed as user units; the client build is a hash-safe wrapper script |
| Testing | Manual black-box campaign over HTTP against a running instance |

## 4.4 How Testing Was Done

Testing was manual, black-box and integration-oriented, exercised against a running instance over HTTP with real payloads and real tokens. No automated test project was produced; that gap is stated as a limitation in Section 11.4 and proposed as future work in Section 13.3. What the approach does provide is reach: every endpoint, every state transition, every validation rule and every failure path was executed, because the seed dataset deliberately contains records in every status.

---

# 5. Backend Implementation

The backend is the graded programming artefact and is described in most detail. The interface is documented separately in Chapter 10.

## 5.1 Composition Root and Startup

| Registration | Lifetime | Reason |
|---|---|---|
| Application services | Scoped | One instance per request; they hold no cross-request state |
| Data manager | Singleton | Owns the six in-memory datasets and the write lock, so every request sees the same state |
| AI service | Singleton | The underlying HTTP client is expensive; it is created once, on first use |
| Template engine | Singleton | A template is compiled once and reused rather than per email |

Settings are bound from configuration through the options pattern and cover signing, email, AI, allowed origins and HTTPS redirection. HTTPS redirection is applied conditionally, because behind the tunnel the application only ever receives plain HTTP and an unconditional redirect would loop. The email template folder is resolved from the content root, then the publish directory, and created if absent, because a published build that lost its templates turned every email-dependent request into a server error.

## 5.2 The Generic Repository

The repository is the most important custom class in the project. It is generic over a constrained type parameter and provides a complete create, read, update and delete surface over one JSON file.

**Load path.** A missing file returns an empty list, so a fresh checkout starts cleanly. The file is read and deserialised; a null result coalesces to an empty list rather than throwing. Every item is then validated, so an invalid record stops start-up instead of surfacing later as a confusing error. Finally the next identifier is derived from the data as the maximum existing identifier plus one, which keeps identifiers unique and increasing across restarts.

**Write path** is described in full in Section 7.3.

| Operation | Behaviour |
|---|---|
| Add | Assigns the next identifier when none is supplied, rejects a duplicate, validates, appends |
| Update | Locates the record by identifier, throws when it is absent, validates, replaces in place |
| Remove | Removes the record if present and reports whether it did |
| Enumeration | Exposes the underlying list, so every query operator works directly against a dataset |

## 5.3 The Data Manager

The data manager owns the six datasets and is the only component that understands how the entity graph relates.

**Reference rebuilding.** On disk a skill stores an owner identifier and a category identifier. In memory it must hold live references, because the response layer projects the category name and the owner name. The rebuild methods restore those references and throw if a reference is dangling, which converts silent corruption into an immediate, explicit start-up failure.

**Seeding.** If the category file is empty, three defaults are inserted and saved, so the marketplace works from a clean checkout.

**Derived counters.** The skill count on each category is recomputed from the actual skills and written back only if it changed, which repairs a counter that a manual edit desynchronised.

**Multi-file save.** All six files are written under a single lock, so no request can observe a partially updated set.

## 5.4 Data Transfer Objects and the Envelope

Entities are never returned to a client. Each is projected into a transport-safe shape, and one generic envelope carries every response, with success and failure variants deriving from it. If a failure response is built with no error list, a generic entry is injected so the contract can never be empty. The layer also filters privacy: the public profile response has no email field at all, and the owner embedded in a skill response is blanked when the skill is shown on a public profile.

## 5.5 Service Layer

### 5.5.1 Identity and Tokens

Registration checks that the password is present and the email is unused, hashes the password, stores the user and sends a welcome message. Login verifies the hash and issues a token pair; a wrong password and an unknown email produce the same message, so the response cannot be used to discover which accounts exist. Refresh tokens are generated from a cryptographic random source and rotate on every use, so a replayed token is already dead.

### 5.5.2 Marketplace

A skill that participates in any exchange or favour cannot be deleted, because the history would become unresolvable. User search by skill supports two semantics, requiring every named skill or any of them. Reassigning a skill's category decrements the old category and increments the new one, and only when the category actually changed.

### 5.5.3 The Exchange Engine

This is the largest service. It handles creation with valuation, counter-offers, status-guarded transitions, item tracking, proof submission with scoring, mutual verification, partial refutation and payout.

**Creation** resolves both parties, confirms that each referenced skill exists and belongs to the party offering it, prices the proposal, applies the points and persists before notifying.

**Counter-offers** are new exchanges with the parties swapped, linked to the parent and numbered, rather than ad-hoc edits at the call site.

**Proof submission** is the most safety-critical method, and it runs in a fixed order: confirm the caller is a participant; confirm the status allows proof; confirm the caller has not already submitted; confirm all of the caller's own items are complete; validate the uploads; ask the AI to score them; **gate on the score before mutating any state**, so a failing score writes nothing; **re-check the status and the submitted flag after the await**, which closes the window opened by the asynchronous call; persist; and notify.

**Verification and payout.** Each side verifies the other's work. When both have verified, the exchange completes and each side is paid on a score-weighted basis.

**Partial refutation** resets only the refuted side and clears only that side's flag, so the other party's completed work survives.

### 5.5.4 The Favour Engine

Submission checks the balance and deducts it before the favour becomes visible, so a provider can never accept work that is not funded. Both the cancel and the decline path restore the exact escrowed amount. The requester's optional bonus is bounded by the valuation. The anti-farming cap is computed at verification time from the pair's completed history, and the payout is scaled by the proof score, so poor work earns proportionally less.

### 5.5.5 Ratings, Profiles and Uploads

A rating is derived from the full review set rather than adjusted incrementally, so it cannot drift out of sync. The leaderboard uses a four-key ordering so the ranking is total and deterministic, and the result limit is clamped so a hostile query cannot request the entire table. The portfolio is computed from completed work rather than stored, so it can never contain an entry the transaction log does not support. Uploads are validated by a dedicated static validator before any AI call.

## 5.6 Controller Layer

Controllers are thin and follow one shape: extract the caller from the token, call the service, translate exceptions into responses. The caller identity is never read from the request body, so a user cannot act as another by tampering with a payload. Exception filters group related exception types into one handler, which keeps the controller short without losing the distinction between invalid input and not authorised.

## 5.7 The AI Subsystem

Model output is untrusted text, and it arrives in several shapes. The cleaning pipeline removes native reasoning blocks, strips inline reasoning tags including a stray closing tag and an unclosed opening tag, unwraps markup fences, and locates the first complete JSON object with a scanner that ignores braces inside string literals and honours escapes. Only then is the payload deserialised.

Results are then normalised before they can affect the economy: item points clamped to 5 through 50, bonus points to 0 through 20, proof scores to 0 through 100 with non-numeric values mapped to zero, and a short list padded or truncated to the expected item count. One automatic retry is issued when the first response is not valid, with a corrective reminder appended.

The failure policy is the central decision of the subsystem and is applied per call site rather than globally.

```text
 AI unreachable / malformed output
 |
 +-------------------------+-------------------------+
 |                         |                         |
 VALUATION                 PROOF EVALUATION
 FAIL OPEN                 FAIL CLOSED
 -> deterministic defaults -> refuse; nothing is credited
 -> users can still trade   and the submission is rejected
 -> platform stays usable   -> unverified work is never
                               auto-approved
```

Uploaded images are held in memory for the duration of the request and never written to disk, which removes any path-traversal surface and leaves no artefact to clean up.

## 5.8 The Notification Subsystem

Each email scenario has a strongly typed model, and the template file name is derived from the model type name, so the mapping from scenario to template is a naming convention rather than a lookup table. Relative action paths are expanded against the configured application URL, so every message carries a working deep link. The send path is wrapped so a mail failure is logged rather than propagated, and if credentials are absent the service logs a warning and returns, which keeps local development working without mail access. All 28 templates are self-contained with inline styles, because mail clients strip external stylesheets and frequently block vector graphics.

## 5.9 Client Integration Contract

The client depends on a small, stable contract: the base URL is injected at serve time; a bearer token accompanies every request except the public authentication paths; every response uses the one envelope, which the client unwraps; a 401 triggers a single refresh and one replay of the original request; the content type is stripped for form data so the browser sets the boundary; and not-found from a list endpoint is mapped to an empty array.

---

# 6. Programming Concepts Used

## 6.1 Object-Oriented Programming

Each entity is a class with private-by-default state exposed through properties, and its invariants are protected by keeping mutating logic inside the entity or its service rather than exposing setters that can produce an illegal state. Every string is initialised to an empty value and every value type to a sensible default, so an object is never uninitialised. Polymorphism appears in the response layer, where the success and failure envelopes derive from one base type, so a client handles one type regardless of outcome. Stateless operations are static, which states that no instance state is involved.

## 6.2 Interfaces and Generics

Interfaces are used at every boundary where substitution or testability matters.

| Interface | Purpose |
|---|---|
| Entity contract | Enables the generic repository through a type constraint |
| Seven service interfaces | The application service contracts |
| AI provider interface | The model vendor can be replaced |
| Email provider interface | The mail transport can be replaced |

The repository is a generic class constrained so that every element has an identifier and a validation method, which removes all runtime type checking and guarantees at compile time exactly what the repository needs. The project uses the full breadth of the generic collection family: lists, dictionaries, hash sets for constant-time membership tests, and read-only views of both.

## 6.3 LINQ

LINQ is the query mechanism throughout; there is no hand-written loop over a collection in the service layer. The operators used are:

| Operation | Where it is applied |
|---|---|
| Filtering with composed predicates | Marketplace search, built up from whichever filters the caller supplied |
| Projection | Mapping an entity to its response shape |
| Aggregation | Summing item points; averaging review ratings |
| Multi-key ordering | The leaderboard ranks by reputation, then rating, then review count |
| Grouping | Skills by owner, and by category |
| Quantifiers | Checking that a user is party to an exchange and that every item is complete |
| Deferred execution | Every query is lazily composed and materialised only at its terminal operator |

String comparisons are made explicitly case-insensitive rather than relying on the current culture, so search behaves identically on every machine.

## 6.4 Enumerations and State Modelling

Statuses are enumerations, not strings or integers, so an illegal value cannot be assigned. They are serialised as names, so a stored file reads as a word rather than a magic number, and they drive the transition guards described in Section 3.3.

## 6.5 Asynchronous Programming

Every method that touches a file, the network or the model endpoint is asynchronous and awaited. Two patterns matter. The proof submission re-checks its preconditions after the await, because the state can change while the model is thinking. The client refreshes its token once even when several requests fail at the same moment, so concurrent failures cannot invalidate each other's rotated token.

## 6.6 Attributes and Serialisation

Attributes carry the cross-cutting concerns: authorisation roles on endpoints, model binding sources, validation constraints on entity properties, and serialisation control. Navigation properties are excluded from serialisation so only identifiers reach disk, which is what makes a flat file possible for a graph of objects.

## 6.7 Concurrency

The data manager holds a lock object and writes all six files inside it, so no request can observe a partially updated set of datasets. The AI client is created once through a lazy initialiser configured for thread-safe publication, so concurrent first requests cannot construct two clients.

## 6.8 Date, Time and Numeric Handling

All timestamps are stored in UTC, and the anti-farming window is a UTC subtraction rather than a local-time comparison. Point arithmetic uses deterministic midpoint rounding so payouts carry no floating-point bias, and every value coming from the model is clamped before use.

---

# 7. File-Handling Implementation

## 7.1 Storage Rationale

The original plan was an object-relational mapper over SQLite. The delivered system uses a hand-written generic JSON repository instead.

| Consideration | Reason for the JSON store |
|---|---|
| No external dependency | Nothing to install, configure, back up or migrate; the application runs from a folder |
| Inspectability | The whole dataset can be read, edited and diffed in a text editor, so data changes appear in the commit history |
| Control over durability | The atomic write and backup rotation are explicit and verifiable by inspection |
| Scale | 268 records across six files, the largest about 67 KB, so a full rewrite per save is a few milliseconds |
| Syllabus value | It exercises file input and output, serialisation, generics and collections directly |

## 7.2 File Layout

```text
backend/Data/Data/
├── users.json       + users.json.bak       (34 records,  16,660 bytes)
├── categories.json  + categories.json.bak  (14 records,   2,099 bytes)
├── skills.json      + skills.json.bak      (134 records, 42,223 bytes)
├── exchanges.json   + exchanges.json.bak   (34 records,  67,109 bytes)
├── favours.json     + favours.json.bak     (20 records,  22,078 bytes)
└── reviews.json     + reviews.json.bak     (66 records,  16,270 bytes)
```

## 7.3 The Save Path: Atomic Write and Backup Rotation

```text
   Save()
     |
     v
   (1) ensure the target directory exists
     |
     v
   (2) serialise the whole collection to text
     |
     v
   (3) write the text to a temporary file
     |
     v
   (4) rotate the previous file to the backup name
     |
     v
   (5) promote the temporary file to the live name
```

Steps 3 to 5 implement a two-phase, rename-based commit. The live file is never opened for writing, only replaced by a rename, and a rename within one directory is atomic, so a reader sees either the complete old file or the complete new one. Writing to a temporary file first means a crash, a full disk or a serialisation failure leaves the original intact. The rotation happens after the new content is safe, so a crash between the last two steps leaves the previous generation recoverable. The overwrite flag makes both moves idempotent.

**Recovery.** If the live file is ever corrupt, the operator copies the backup over it and restarts. Because the backup is always the state immediately before the last successful write, the loss is bounded by one transaction.

## 7.4 Serialisation Options

| Option | Effect on the stored file |
|---|---|
| Indented output | The file is readable and reviewable in a diff |
| Camel-case naming | Field names match the HTTP API |
| Nulls omitted | Absent fields are not written at all |
| Cycle handling | An accidental reference cycle cannot loop forever |
| Case-insensitive reads | A hand-edited file with different casing still loads |
| Enums as names | A status is stored as a word rather than a number |

## 7.5 Breaking and Rebuilding References

The entities reference each other, so a naive serialisation of the graph would be either infinite or enormous. On write, navigation properties are excluded and only identifiers reach disk. On read, the data manager rebuilds the references immediately and throws if one is dangling. The order is deliberate: skills before exchanges, because exchanges reference skills, and counter synchronisation after skills, because it counts them.

## 7.6 Failure Modes and Recovery

| Failure | Detection | Response | Recovery |
|---|---|---|---|
| Data file missing | Existence check | Empty dataset; categories seeded | Automatic |
| Data file empty | Null result on deserialisation | Empty dataset | Automatic |
| Data file invalid | Serialisation exception | Application refuses to start | Restore the backup |
| Record breaks its invariant | Validation on load | Refuses to start, naming the rule | Correct or restore |
| Dangling reference | Reference rebuild | Refuses to start, naming the identifier | Correct or restore |
| Disk full during write | Write exception | Original untouched; temporary file partial | Free space and retry |
| Crash between renames | On next start-up | Backup holds the previous generation | Copy the backup over the live file |
| Template folder missing | Existence probe | Folder created; failure stays per email | Restore templates |
| Upload too large | Validator | Rejected before any AI call | Upload a smaller file |

## 7.7 Known Limitations

1. **Full rewrite per save.** Every mutation rewrites the whole dataset. Fine at this scale, unsuitable for large collections.
2. **Linear scans.** Every lookup is a linear search. Irrelevant at 134 skills, but it is linear per request.
3. **One backup generation.** Only the previous state is retained; rotating generations would be safer.
4. **Single writer.** The lock protects one process. Two instances against the same folder would overwrite each other.
5. **Cross-file consistency.** The six renames are not one transaction, so a crash between two files can leave an inconsistency, which the start-up scan then detects.

The migration path is explicit: because the repository sits behind one type, replacing it with a relational implementation would leave the service layer untouched.

---

# 8. Input Validation

## 8.1 Strategy

Validation is defence in depth: six independent layers, each of which would still be safe if the layer above it were removed. Each produces a specific, actionable message rather than a generic complaint, because the message is returned to the client and displayed verbatim.

```text
  Client-side pre-check        (immediate feedback)
          |
  L1  HTTP model binding       (types, required fields, well-formed input)
          |
  L2  Request shape            (null checks, argument guards)
          |
  L3  Service business rules   (state, ownership, funds, references)
          |
  L4  Entity invariants        (validated on every write and every load)
          |
  L5  File and upload checks   (count, size, type, signature bytes)
          |
  L6  Output normalisation     (clamping, trimming, safe defaults)
```

## 8.2 Entity Invariants

| Entity | Invariants |
|---|---|
| **User** | Username required and at most 50 characters; email and password hash required; bio at most 500 characters; reputation, points and rating count never negative; rating between 0 and 5 |
| **Category** | Name and description required; skill count never negative |
| **Skill** | Name required; proficiency between 1 and 5; owner and category identifiers positive |
| **ExchangeItem** | Title required; skill and provider identifiers positive; points never negative |
| **Exchange** | Title required; parties positive and distinct; at least one item per side; bonus never negative |
| **Favour** | Parties positive and distinct; title required; at least one requested item; bonus never negative |
| **Review** | Identifiers positive; reviewer distinct from reviewee; rating between 1 and 5; comment at most 1000 characters |

The critical property is where validation runs. The repository calls it itself, so it cannot be bypassed: a developer who forgets to check in a service method still cannot write an invalid entity, and a record loaded from disk is validated at start-up.

## 8.3 Business Rules

These depend on application state, so only the service layer can check them, and each is enforced before any state change is written.

| Area | Rules |
|---|---|
| **Existence** | Referenced users, skills and categories must exist; a skill offered in an exchange must belong to the party offering it |
| **Composition** | At least one item on each side; every item carries a title |
| **Self-trade** | A user cannot exchange, favour or review themselves |
| **Exchange authority** | Only the offeree may accept, reject or counter; only the offeror may cancel; only an item's provider may toggle it |
| **Favour authority** | Only the requester may cancel; only the provider may accept or reject |
| **Status preconditions** | Every transition checks the current status first; proof is accepted only in the allowed states; only drafts are editable; only a draft or a request may be cancelled |
| **Proof submission** | One submission per side; all of the party's own items must be complete first; an item cannot be completed twice; a party cannot verify twice |
| **Funds** | The balance must cover the total; the extra bonus is capped at the lower of twice the base and 100 |
| **Reviews** | Only completed tasks may be reviewed; one review per reviewer per task |
| **Categories** | Names must be unique; deletion is blocked while referenced |

## 8.4 File and Upload Validation

| Rule | Value | Reason |
|---|---|---|
| External links | Rejected | A link cannot be inspected by the vision model |
| File count | 1 to 5 | Bounds request size and inference cost |
| File size | At most 10 MB each | Prevents memory exhaustion during encoding |
| Allowed types | JPEG, PNG, WebP | The formats the model handles reliably |
| Empty file | Rejected | A zero-byte file is not evidence |
| Signature bytes | Required | Defeats type spoofing |
| Written to disk | Never | Removes path traversal and leftover artefacts |

## 8.5 Validation of Untrusted Model Output

The model is treated as an untrusted input source, exactly like a user.

| Threat | Control |
|---|---|
| Point value out of range | Clamped to 5 through 50 for items, 0 through 20 for bonus |
| Wrong number of scores | Padded with a default or truncated to the expected count |
| Non-numeric or infinite score | Mapped to zero, then clamped to 0 through 100 |
| Summary containing markup | Stored and rendered as plain text |
| Prompt injection in an image or a note | The evaluation prompt instructs the model to ignore such instructions |
| Malformed output | One retry, then a fallback for valuation or a refusal for proof |

---

# 9. Exception Handling

## 9.1 Strategy

The project uses a deliberate exception vocabulary. The type thrown is itself the semantic classification of the failure, and the controller layer is the only place that classification is translated into an HTTP status. This keeps business rules free of HTTP concepts while still producing precise, uniform responses.

## 9.2 The Vocabulary

| Exception | Thrown when | Typical status |
|---|---|---|
| Validation exception | An entity violates one of its own declared invariants | 400 |
| Argument exception | A caller passes an argument that cannot be used | 400 |
| Invalid operation | The request is well formed but invalid in the current state: wrong status, missing record, insufficient funds, proof below threshold, signing key too short | 400 or 404 |
| Unauthorised access | The caller is authenticated but is not the owner or permitted party | 403, or 404 to avoid leaking existence |
| Operation cancelled | The request was cancelled by the client or the host | No response; the pipeline unwinds |
| Serialisation exception | The model returned a payload that is not valid | Caught inside the AI service, retried once, then handled by the failure policy |

These distinctions are not cosmetic. Each maps to a different client behaviour: fix your input, re-authenticate, this is not yours, it does not exist, or the server has a problem. A system that funnels every failure into one status leaves the client unable to tell a typo from an expired session.

## 9.3 The Handling Pattern

```text
 Service layer            Controller layer           HTTP
 --------------            ---------------           ----
 Validation exception  ──▶ caught together    ──▶   400 Bad Request
 Argument exception    ──▶ caught together    ──▶   400 Bad Request
 Invalid operation     ──▶ same filter        ──▶   400, or 404 when the
                                                    message denotes a
                                                    missing record
 Unauthorised access   ──▶ caught separately  ──▶   403 Forbidden
 Operation cancelled   ──▶ never caught       ──▶   request cancelled
                                  |
                                  v
                        one envelope with a typed error list
```

Four design points matter. Exception filters group related types into one handler, which keeps the controller short without losing the distinction between invalid input and not authorised. The exception message is preserved and returned to the client, and it is written to be actionable, so the interface can display it directly. Ownership failures return not-found rather than forbidden, which prevents an attacker from enumerating other users' transactions. The try block wraps only the service call, so the handler cannot accidentally swallow an infrastructure fault.

## 9.4 The Response Envelope

On failure the same envelope is returned with the success flag false, a null payload and a typed error list. The type field carries a coarse machine-readable category such as invalid input, invalid credentials, not found or forbidden, while the message carries the precise reason.

## 9.5 The Two Failure Policies

The most important exception-handling decision in the project, made per call site rather than globally. A valuation is a pricing operation: if it fails, a neutral default is a safe substitute and the platform stays usable. A proof evaluation is an authorisation operation: if it fails, there is no evidence the work was done, and the only safe answer is to refuse. The two have opposite risk profiles, so they must not share a policy. Cancellation is never treated as a failure and is re-thrown so the pipeline unwinds properly.

## 9.6 Resilience Against Malformed Model Output

Model output is the least predictable input the system consumes, so it has a dedicated recovery path: strip reasoning and markup, locate the first complete JSON object, deserialise, clamp, and on failure retry once with a corrective reminder before applying the policy for that call site.

## 9.7 Client Error Handling

The client mirrors the same vocabulary. A 401 triggers a single refresh and one replay of the original request. A 403 shows a permission message. A 404 from a list endpoint becomes an empty list so a search view shows no matches rather than failing. A network failure reports that the backend is unreachable rather than an opaque error.

---
# 10. User Interface and Experience Design

> **Note on authorship.** This is a backend project: the assessed work is the C# service described in Chapters 5 to 9. The front end documented here was **produced with AI assistance** and then integrated and adjusted against the API. It is included because the interface is part of the delivered system, not because it is the graded component.

## 10.1 Design Direction

The interface follows a **vibrant cyber-modern** direction: a dark, high-contrast canvas with luminous accent colour, soft glass surfaces and restrained motion. The palette is defined once as theme tokens and consumed everywhere, so the whole product changes appearance from one place rather than through per-file edits.

| Token group | Light | Dark (default) |
|---|---|---|
| Canvas | `#f8fafc` | `#040712` |
| Surface | `#ffffff` | `#0a1020` |
| Subtle fill | `#f1f5f9` | `#111b33` |
| Text primary / secondary / muted | `#0f172a` / `#334155` / `#64748b` | `#f8fafc` / `#cbd5e1` / `#94a3b8` |
| Brand | `#6366f1` | `#38bdf8` |

Two typefaces are used: **Plus Jakarta Sans** for interface text and headings, with tight negative tracking on headings, and **JetBrains Mono** for identifiers and figures. Numeric values use tabular lining figures so a balance does not jitter as it changes. Corner radii follow a fixed scale from 6 px to 32 px, and elevation uses a small set of named shadows, including coloured glows reserved for the two balances.

## 10.2 Colour as Meaning

Colour carries economic meaning rather than decoration, which is the central idea of the product made visible:

| Colour | Meaning | Where it appears |
|---|---|---|
| **Amber** | Favour Points, the spendable balance | Balance pill, escrow totals, cost warnings |
| **Emerald** | Reputation, the lifetime score | Balance pill, verified badges, completed states |
| **Indigo** | Brand and primary action | Buttons, links, focus rings, active navigation |
| **Rose** | Destructive or failing | Rejections, refutations, validation errors |

The persistent top-bar widget shows both balances side by side as amber and emerald pills, each with a tooltip explaining what the number means, because a user must never confuse money they can spend with standing they cannot lose. Gradient text is used sparingly, with separate amber and emerald gradients reserved for the two currencies.

## 10.3 Layout and Navigation

The application shell is a persistent sidebar with a sticky top bar. Navigation is grouped by intent rather than by entity: **Discover** (marketplace, leaderboard), **Workspace** (exchanges, favours), **Account** (profile and portfolio) and **Admin** (categories, shown only to administrators). The sidebar collapses to icons on a desktop and becomes a drawer on a small screen. A breadcrumb in the top bar is derived from the current route, so the user always knows where they are.

The exchange and favour workspaces use a two-column layout on a wide screen, with the action panel beside the detail, and collapse to a single stacked column on a narrow one. Cards use a translucent surface with a background blur and lift slightly on hover.

## 10.4 Component System

Nineteen primitives provide consistency: avatar, badge, button, card, confirmation dialog, empty state, input, modal, rating stars, reveal-on-scroll wrapper, select, skeleton, logo, splash intro, status badge, stepper, tabs, textarea and tooltip. Feature components are grouped by function into layout, modals, profile, skills and 3D folders. Two Three.js scenes provide the landing visualisation and the authentication portal.

## 10.5 Motion and Feedback

Motion is used to explain, not to decorate: content fades up as it enters the viewport, loading placeholders shimmer, the hero background drifts slowly, and state changes are confirmed by a toast. Every animation is disabled when the operating system requests reduced motion, and the same check guards the reveal wrapper and the splash intro, so the interface degrades to a static one rather than an uncomfortable one.

## 10.6 Key Flows

**Landing.** A sticky header, a hero with a gradient headline and an ambient background, then sections introducing the two trade modes and the point economy.

**Marketplace.** Search and filters above a card grid, with a proficiency meter on each listing and an empty state that reads as no matches rather than as a failure.

**Exchange workspace.** The full negotiation in one place: item checklists for both sides, proof upload, verification and refutation, with a stepper showing how far the trade has progressed.

**Favour flow.** Draft-first in three steps. The client auto-saves unsaved draft edits before submitting, so a stale total is never escrowed by accident; the bonus slider uses the same cap as the server; and the submit button is disabled when the projected cost exceeds the balance, so insufficient funds are caught before a round trip.

**Partner picker.** Because the API exposes no global user search, the picker builds its candidates from the owners of offered skills plus the leaderboard and loads each candidate's skills, so the user is never asked to type a numeric identifier.

**Proof submission.** The modal enforces the same image rules as the server, shows the file list with sizes and explains which formats are accepted.

## 10.7 Accessibility

Semantic headings and labelled controls throughout; keyboard-operable modals with focus trapping and escape handling; a visible two-pixel focus ring on every interactive element; tap targets that avoid double-tap zoom; smooth scrolling that respects reduced motion; and a layout that remains usable from a narrow phone to a wide desktop.

## 10.8 State and Data Management

All remote data is fetched through typed query hooks sharing one key factory, and mutations invalidate the affected keys, so an escrow or a payout updates every view showing a balance. Two contexts hold client state: the authentication context binds the current user to the identity query rather than keeping a second copy, and mirrors the token pair into local storage with a subscription so multiple tabs stay in step; the theme context holds the light, dark or system preference and defaults to dark.

Permission and state-transition rules live in pure helper functions that return a capability object, and the interface renders its buttons from those flags. The client therefore cannot offer an action the server would refuse, and the banners and the buttons cannot disagree.

## 10.9 Interface Scope

The interface was built to demonstrate the backend rather than to be a product. Deliberate simplifications: no real-time push, since the client polls; no infinite scroll; no link-based proof; and no messaging inbox, since notifications are email only.

---

# 11. Testing

## 11.1 Approach and Extent

Testing was manual, black-box and integration-oriented, exercised against a running instance over HTTP with real payloads and real tokens. No automated test project exists; that is stated here rather than implied, listed as a limitation in Section 11.4, and proposed as future work.

| Property | How it was achieved |
|---|---|
| Every endpoint reachable | All 51 exercised over HTTP with real tokens |
| Every state transition reachable | The seed data contains records in every status |
| Every validation rule reachable | Deliberately malformed payloads against every guarded endpoint |
| Every failure path reachable | Each exception type provoked individually |
| Data integrity verifiable | The seed dataset is committed at each expansion, so any run can be diffed against a known-good state |

## 11.2 Levels Performed

| Level | Technique | Extent |
|---|---|---|
| **Unit-equivalent** | Direct invocation of validation and normalisation helpers with crafted inputs | Upload validator, entity validation, point and score normalisation, output extraction, signature matching |
| **Component** | Repository behaviour against temporary files | Load, save, add, update, remove, identifier assignment, backup rotation |
| **Service** | Business rules through the API with authenticated identities | All 51 endpoints |
| **Integration** | Full flows across multiple endpoints | Exchange lifecycle, favour lifecycle, review and leaderboard update, portfolio generation |
| **External** | Real model endpoint and a real mail server | Valuation, proof evaluation, template rendering, delivery |
| **Static** | Compiler diagnostics | Clean build with nullable warnings; strict client type check clean |

## 11.3 Representative Scenarios

A full campaign of **86 black-box scenarios** was executed. The rows below record the cases that exercised a distinct rule, boundary or failure path; the remainder covered routine success paths and repeated variants.

| # | Scenario | Expected | Observed |
|---|---|---|---|
| T-06 | Log in with an unknown email | 401, message identical to a wrong password | As expected; no account enumeration |
| T-15 | Delete a skill used by an exchange | 400, reference message | As expected |
| T-25 | Counter-offer | 200, new exchange, roles swapped, parent linked | As expected |
| T-28 | Proof with a renamed executable | 400, signature check rejects it | As expected |
| T-34 | Proof scoring below 50 percent | 400 with the summary, and no state written | As expected, confirmed by reading the record |
| T-35 | Both parties verify | 200, completed, both balances credited | As expected; the amount matched the formula exactly |
| T-44 | Cancel a requested favour | 200, cancelled, refunded in full | As expected; the balance was restored exactly |
| T-48 | Third boosted favour inside 30 days | Award at base value, cap flag set | As expected; the uplift was removed |
| T-56 | Break a foreign key | Start-up fails, naming the identifier | As expected |
| T-69 | Model unreachable, valuation | 200 with fallback points; platform usable | As expected |
| T-70 | Model unreachable, proof | 400; nothing credited | As expected |
| T-81 | Several simultaneous 401 responses | One refresh; session survives | As expected |

## 11.4 Test Data and Known Gaps

The dataset was grown so every branch had realistic data: 34 users, 14 categories, 134 skills split 103 offered and 31 wanted, 34 exchanges across all eight statuses, 20 favours across all eight statuses, and 66 reviews. Because it is committed as plain data, it doubles as a regression fixture and as the demonstration data for the deployment.

| Gap | Impact | Mitigation |
|---|---|---|
| No automated unit test project | Service regressions would not be caught automatically | Manual coverage of every endpoint; strict type checking; versioned fixtures |
| No automated integration suite | Lifecycles verified by hand rather than by script | Each lifecycle executed end to end; seed data encodes every branch |
| No load or performance testing | Behaviour under concurrent load is unmeasured | The save lock and singleton lifetimes were reasoned about explicitly |
| No automated interface suite | Interface regressions are caught by hand | Pure permission helpers and a clean strict type check reduce the risk |
| Model results are non-deterministic | Scores cannot be asserted exactly | Clamping, retry and the failure policies make the behaviour deterministic |
| Mail delivery needs a live server | A failure is silent by design | Failures are logged with template, recipient and subject |

**Summary.** 86 scenarios, 51 of 51 endpoints, all eight exchange and all eight favour statuses, every catalogue entry in Sections 8.2 and 8.3, every exception type, and 28 of 28 templates. Nine defects were found and fixed during the campaign.

---

# 12. Results and Discussion

## 12.1 Achievement of Objectives

| Objective | Status | Evidence |
|---|---|---|
| O1 Secure registration and sessions | Achieved | Registration, login, refresh and role gating verified; hashed passwords; signed rotating tokens |
| O2 Offered and wanted skills by category | Achieved | 134 skills across 14 categories, split 103 and 31 |
| O3 Searchable, filterable marketplace | Achieved | Five composed filters, all verified |
| O4 Direct swaps with a full lifecycle | Achieved | All eight exchange states reachable, including counter-offers |
| O5 Favours funded by a spendable currency | Achieved | Full lifecycle with escrow and exact refund |
| O6 Automatic valuation | Achieved | Three request types, three prompts; verified against a live endpoint |
| O7 Verifiable proof before release | Achieved | Image-only uploads, signature checks, 50 percent threshold, mutual confirmation |
| O8 Anti-farming protection | Achieved | Pair-scoped 30-day cap verified on the third favour |
| O9 Auditable, dependency-free persistence | Achieved | Six files, atomic writes, backups, start-up integrity scanning |
| O10 Uniform REST API | Achieved | 51 endpoints, one envelope, typed error categories |
| O11 Notifications for consequential events | Achieved | 28 templates, all compiling and dispatched |
| O12 Responsive interface | Achieved | 15 routes, dual-balance display, leaderboard, verified portfolio |

All twelve objectives are met.

## 12.2 Scale of the Delivered System

| Measure | Value |
|---|---|
| Backend source | 5,801 lines across 50 C# files |
| Frontend source | 16,886 lines across 82 TypeScript files |
| Email templates | 28 files, 5,433 lines |
| Controllers, services, interfaces | 7, 8, 10 |
| REST endpoints | 51, plus a health probe |
| Persisted data | 6 files, 268 records, about 167 KB |
| Version history | 51 commits over 24 days |

## 12.3 Business Rules Validated

| Rule | Result |
|---|---|
| Points are released only after proof and mutual confirmation | No balance changed in any path that did not reach completion |
| Poor proof earns proportionally less | Payout scaled by score; a zero score earns nothing |
| A failed inspection never auto-approves | Fail-closed policy confirmed |
| A failed pricing never blocks trading | Fallback policy confirmed |
| Escrowed points are never lost | Cancel and reject restored the exact amount |
| Reputation is never reduced by spending | Only completion paths mutate reputation |
| Colluding pairs cannot inflate reputation | The uplift was removed on the third favour in 30 days |
| History cannot be orphaned | Skill and category deletion refused while referenced |

## 12.4 Discussion

**What worked well.** The layered design paid for itself when the AI provider was integrated: because the service layer depends on an interface, the model client was added without touching a controller or a business rule. The atomic write meant that corrupting a data file produced a clear start-up refusal rather than a silent wrong answer. Choosing a hand-written repository over a mapper forced the file handling to be designed rather than inherited, which is what the syllabus assesses.

**What was difficult.** Model output was the hardest part: it is untrusted and arrives in shapes that change between providers, and three separate extraction problems had to be solved before a single value could be trusted. The asynchronous proof call opened a real race, because state can change while the model is thinking, so the preconditions are re-checked afterwards. The two failure policies came from reasoning about risk rather than convenience.

**Performance.** The largest data file is about 67 KB, so a save is a few milliseconds and reads are in-memory. A full-file rewrite per mutation and a linear scan per lookup are both acceptable at this scale and would not be at a larger one.

## 12.5 Deviations from the Original Plan

| Deviation | Reason |
|---|---|
| Hand-written JSON repository instead of a relational mapper | No external dependency, and the file-handling work is assessed directly |
| Proof restricted to images, with links and documents deferred | The model can inspect images directly; link scraping was out of scope |
| No real-time transport | Polling through the query layer met the need without a second connection model |
| No automated test suite | Time was spent on breadth of behaviour and manual verification instead |

## 12.6 Requirement Compliance

| Class | Total | Fully met |
|---|---|---|
| Functional requirements | 28 | 28 |
| Non-functional requirements | 12 | 12 |
| API endpoints | 51 | 51 |
| Frontend routes | 15 | 15 |

The platform was deployed as two services on Linux, an API bound to loopback and a static server for the client bundle, with public access through a TLS-terminating tunnel, a health probe, and structured logging to the system journal.

---

# 13. Conclusion and Future Work

## 13.1 Conclusion

SkillSwap was built to remove a real friction in peer-to-peer skill exchange, and it does so with a mechanism unusual for a student project: both the pricing and the verification sit inside the transaction workflow rather than around it. The backend is a layered application in which each layer has one responsibility, the persistence layer is written by hand and verifiable by inspection, and the point economy is protected by escrow, a proof threshold and a pair-scoped cap.

Every objective was met, every endpoint and state transition was exercised, and the limitations are recorded rather than hidden. The system is small by design, and where it would not scale the report says so.

## 13.2 Key Contributions

1. **A working two-mode exchange economy** that separates spendable balance from lifetime reputation, so spending never erodes standing.
2. **AI inside the transaction**, with a deliberately asymmetric failure policy: pricing fails open, inspection fails closed.
3. **A hand-written persistence layer** with atomic writes, one-generation backup and start-up integrity scanning.
4. **A verifiable proof-of-work path**, where no point moves without image evidence, a passing AI score and mutual confirmation.
5. **An anti-farming guardrail** scoped to a pair and a time window, which targets collusion without penalising active traders.

## 13.3 Limitations

| Area | Limitation |
|---|---|
| **Storage** | Full rewrite per save, linear lookups, one backup generation, single writer, no cross-file transaction |
| **Testing** | No automated unit, integration, interface or load suite; all verification was manual |
| **Interface** | No real-time push, no infinite scroll, no link-based proof, no messaging inbox |
| **AI** | Scores are non-deterministic; evaluation depends on an external endpoint and an external model |
| **Scale** | Designed for a single instance on a single host; no multi-tenancy and no horizontal scaling |
| **Economy** | Points have no monetary value and no settlement path |

## 13.4 Future Enhancements

| Priority | Enhancement |
|---|---|
| 1 | An automated test suite, starting with the service layer and the repository |
| 2 | A relational implementation behind the existing repository type, with indexed queries |
| 3 | Rotating multi-generation backups and a cross-file write-ahead log |
| 4 | Document and link proof, with sandboxed retrieval and scanning |
| 5 | Dispute resolution when the parties disagree, beyond the current refutation path |
| 6 | Mobile clients against the existing API |

---
