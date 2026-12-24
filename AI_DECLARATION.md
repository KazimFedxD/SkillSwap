# AI Usage Declaration

**Project:** SkillSwap, an AI-assisted peer-to-peer skill exchange and favour economy platform
**Course:** CSC 113, Computer Programming Lab
**Institution:** Bahria University, Karachi Campus
**Declaration date:** 24 December 2026

---

## 1. Purpose

This file declares, precisely and without omission, where artificial intelligence was used in
building this project and where it was not. The purpose is that an examiner can read the
submission and know exactly which parts of the work are the team's own and which were produced
with AI assistance. We are comfortable declaring this. The core of the project, the C# backend,
was written by the team, and AI was used in a small number of clearly identified places.

Two separate uses of AI are described below. They must not be confused:

1. **AI as a development tool**, meaning an AI assistant that helped write or scaffold parts of
   the source code. This is what Sections 3 and 4 declare.
2. **AI as a runtime component of the product**, meaning the model that prices proposals and
   inspects proof of work while the application is running. This is described in Section 5.

---

## 2. Which AI was used

| Role | Tool or model | Used for |
|---|---|---|
| Development assistant | An AI coding assistant (OpenClaw, running MiniMax models) | The specific items listed in Section 3, and as a reference tool as described in Section 4 |
| Runtime model in the product | MiniMax-M4, called through an Anthropic-compatible endpoint at `api.minimax.io/anthropic` | Valuation of proposals and evaluation of proof images, at runtime |

The runtime model is reached using the official Anthropic SDK, with the base URL and model name
supplied from configuration, so the provider can be changed without modifying code.

---

## 3. Where AI was used to write code

AI was used to produce the following, and only the following, parts of the source:

### 3.1 The email model classes

The strongly typed email model classes in `backend/Email/EmailModels` and Email Templates. These are plain data
classes that carry the values a template needs. The email **service**, the template rendering,
the send path and the failure isolation were written by the team.

And AI was used to link the email service where it is used in the Services


### 3.2 Logging

The structured logging in `backend/AI/AiService.cs` and `backend/Email/EmailService.cs`, together
with the logging level configuration in `backend/appsettings.json`. These are the only two files
in the backend that emit log statements.

### 3.3 The model client in the AI service

The client wiring inside `backend/AI/AiService.cs`: constructing the SDK client, resolving and
normalising the base URL, applying the configured timeout, and creating the client once through a
thread-safe lazy initialiser. The prompts, the output cleaning, the clamping, the retry and the
two failure policies were written by the team.

### 3.4 The front end

The front end, meaning the React and TypeScript application under `frontend/src`, was produced
almost entirely with AI assistance and then integrated against the API. This is the largest single
use of AI in the project, and it is declared plainly because the front end is not the assessed
component. The backend is.

---

## 4. Where AI was used as a reference tool only

Outside the items in Section 3, AI was used as a side tool and not to write code:

- asking questions about language, framework and library behaviour
- looking up API and documentation details
- discussing design options before deciding
- drafting and reviewing prose, including this declaration and the project report

No other backend source file was written by AI. Specifically, the following were written by the
team: the seven entity classes and their validation, the generic JSON repository and the data
manager, the eight services and their interfaces, the seven controllers and the full endpoint
surface, authentication and refresh token rotation, the upload validator, the point economy,
escrow, the anti-farming cap, and the deployment configuration.

---

## 5. AI as a runtime component of the product

Separately from development, the delivered application itself calls a large language model. This
is a feature of the system rather than a tool used to build it:

- **Valuation.** Every exchange proposal and favour draft is priced by the model, which returns
  per-item points and a scope bonus.
- **Proof evaluation.** Every submitted proof image is inspected by the model, which returns a
  completion score and a written justification.

If the model is unreachable, valuation falls back to deterministic defaults so that users can
still trade, while proof evaluation refuses the submission so that unverified work is never
approved automatically.

---

## 6. Scale for context

| Part | Files | Lines | Authorship |
|---|---|---|---|
| Backend (C#) | 53 | 5,801 | Team, except the three items in Sections 3.1 to 3.3 |
| Frontend (TypeScript and React) | 78 | 16,886 | Almost entirely AI-assisted |
| Email templates | 28 | 5,433 | Team |

---

## 7. Declaration

We declare that the above is accurate and complete to the best of our knowledge. The backend
implementation is our own work except where stated. We are willing to explain any part of it,
including the parts listed in Section 3, and to demonstrate the behaviour of any component.

**Team**

- Kazim Abbas, 02-131262-027
- Muhammad Shayan Saqib, 02-131262-101
- Dahir Abdinasir, 02-131242-131
