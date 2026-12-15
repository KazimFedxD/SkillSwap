# Execution Flow 001 — Redesign Email Templates & Regenerate Email Demos

## Overview
This document maps the end-to-end execution flow for transactional email rendering in the SkillSwap backend and local demo rendering in `email-demos/`, along with what was modified during the Vibrant Cyber-Modern email redesign.

---

## 1. Runtime Transactional Email Flow

### Entry Points
- **Auth**: `AuthController.Register` → `AuthService.RegisterAsync` (`backend/Services/AuthService.cs:119`)
- **Exchanges**: `ExchangeController` endpoints (`Propose`, `Counter`, `Accept`, `Reject`, `Cancel`, `SubmitProof`, `Verify`, `Refute`) → `ExchangeService` (`backend/Services/ExchangeService.cs`)
- **Favours**: `FavourController` endpoints (`Submit`, `Accept`, `Reject`, `Cancel`, `SubmitProof`, `Verify`, `Refute`) → `FavourService` (`backend/Services/FavourService.cs`)

### Call Order (Entry → Outcome)

```text
HTTP Request
  └─► AuthController / ExchangeController / FavourController
        └─► AuthService / ExchangeService / FavourService
              ├─► DataManager.SaveChanges()                 (persists state first)
              └─► IEmailService.SendEmailAsync(to, subject, model, ct)
                    └─► EmailService.SendEmailAsync         (backend/Email/EmailService.cs:51)
                          ├─► Validates recipient & SMTP EmailSettings
                          ├─► EmailService.RenderTemplate(model, ct)   (line 39)
                          │     ├─► EmailService.ApplyDefaults(model)  (line 18: fills AppUrl, SupportEmail, absolute ActionUrl)
                          │     ├─► Resolves AppContext.BaseDirectory/Email/Templates/{ModelTypeName}.cshtml
                          │     ├─► File.ReadAllTextAsync(templatePath, ct)
                          │     └─► IRazorLightEngine.CompileRenderStringAsync(templatePath, templateContent, model)
                          │           └─► Compiles & renders dark Cyber-Modern HTML email from *.cshtml
                          ├─► Builds MimeMessage + BodyBuilder { HtmlBody = body }
                          └─► MailKit SmtpClient (ConnectAsync → AuthenticateAsync → SendAsync → DisconnectAsync)
```

### Template Resolution & Build Packaging
- `backend/Program.cs:61-64` registers `IRazorLightEngine` as a singleton pointing at `Path.Combine(AppContext.BaseDirectory, "Email", "Templates")` with `UseMemoryCachingProvider()`.
- `backend/backend.csproj:11-15` declares `<Content Update="Email/Templates/*.cshtml"><CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory></Content>`, copying all 28 `.cshtml` files to `bin/{Configuration}/net10.0/Email/Templates/` on build.

---

## 2. Email Demo Generation & Preview Flow

### Entry Point
- Browser preview entry: `email-demos/index.html` (gitignored local preview gallery).
- Demo generation pipeline: temporary .NET scratch runner referencing `backend/backend.csproj`.

### Call Order (Generation → Preview)
```text
DemoRenderer (scratch console runner)
  └─► Constructs EmailService with RazorLightEngine + sample EmailSettings
        └─► Iterates all 28 concrete EmailModel instances (Welcome, 15 Exchange*, 12 Favour*)
              └─► EmailService.RenderTemplate(model)
                    └─► Writes rendered HTML to email-demos/{ModelTypeName}.html

Browser opens email-demos/index.html
  └─► selectDemo(name) sets <iframe id="previewFrame">.src = "{ModelTypeName}.html"
  └─► User filters templates, navigates via Prev/Next or Arrow keys, and toggles Desktop / Mobile (390px)
```

---

## 3. Specifically Modified in This Change Cycle

### Backend Email Templates (`backend/Email/Templates/*.cshtml` — all 28 files)
No C# services, controllers, DTOs, or `EmailModels` were modified. All 28 RazorLight templates were redesigned to match the new frontend's dark-first **Vibrant Cyber-Modern** theme while keeping every `@model` directive, variable guard, and conditional block intact:
- **Auth (1)**: `Welcome.cshtml`
- **Exchanges (15)**: `ExchangeProposedOfferor.cshtml`, `ExchangeProposedOfferee.cshtml`, `ExchangeCounteredOfferor.cshtml`, `ExchangeCounteredOfferee.cshtml`, `ExchangeAcceptedOfferor.cshtml`, `ExchangeAcceptedOfferee.cshtml`, `ExchangeRejected.cshtml`, `ExchangeCanceledOfferor.cshtml`, `ExchangeCanceledOfferee.cshtml`, `ExchangeProofSubmittedSubmitter.cshtml`, `ExchangeProofSubmittedPartner.cshtml`, `ExchangeVerificationStarted.cshtml`, `ExchangeVerifiedPartner.cshtml`, `ExchangeRefuted.cshtml`, `ExchangeCompleted.cshtml`
- **Favours (12)**: `FavourRequestedRequester.cshtml`, `FavourRequestedProvider.cshtml`, `FavourAcceptedRequester.cshtml`, `FavourAcceptedProvider.cshtml`, `FavourRejected.cshtml`, `FavourCanceledRequester.cshtml`, `FavourCanceledProvider.cshtml`, `FavourProofSubmittedProvider.cshtml`, `FavourProofSubmittedRequester.cshtml`, `FavourRefuted.cshtml`, `FavourCompletedProvider.cshtml`, `FavourCompletedRequester.cshtml`

Visual/structural changes applied across all 28 templates:
- Replaced `#F6F2EA` / `#FCFAF5` / `#FAF7F1` / `#161513` / `#D94E28` / `Fraunces` / brutalist offset shadows with `#040712` cyber-grid canvas, `#0A1020` `rounded-2xl` main cards, `#0D1528` header strips, `#111B33` inset cards, `Plus Jakarta Sans` + `JetBrains Mono`, and `<meta name="color-scheme" content="dark">`.
- Updated the header emblem to a gradient-bordered (`#4F46E5 → #9333EA → #EC4899`) dark `#020617` tile mirroring `SkillSwapLogo.tsx`, paired with `rounded-full` status pills mirroring `StatusBadge.tsx`.
- Updated CTA buttons to gradient `rounded-xl` buttons (`primary`, `emerald`, `danger`, `secondary`) matching `Button.tsx`, Dual-Balance FP/REP cards matching `DualBalanceHud.tsx`, and gradient AI completion progress bars.

### Local Email Demos (`email-demos/` — gitignored, updated on disk)
- Redesigned `email-demos/index.html` with obsidian cyber-grid styling, glass sidebar/toolbar, animated SVG `SkillSwapLogo`, color-coded status dots, and dark preview framing.
- Re-rendered all 28 `email-demos/*.html` files directly through `EmailService.RenderTemplate` so every demo matches production RazorLight output.

### Workflow & Architectural Docs
- Appended decision entry to `decisions.md`.
- Added this execution flow document (`docs/flows/001-redesign-email-templates-and-demos.md`).
