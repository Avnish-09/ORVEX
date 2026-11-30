# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19, Vite, TypeScript, Tailwind CSS 4, React Router, FastAPI, Pydantic, SQLAlchemy, Alembic, Supabase Auth and PostgreSQL, Gemini, OpenRouter, and optional Groq. This stack is fixed by the product brief.

## Users

Primary users are college students in India who want to choose a career direction, develop relevant skills, build evidence through projects, and find internships or entry-level opportunities. International students and early-career professionals are future audiences.

## Product Purpose

ORVEX is a connected career development and execution platform. It brings a student's education, goals, skills, learning, projects, resume, applications, and outcomes into one career profile so the student can choose and complete a useful next step.

## Positioning

ORVEX links career discovery and skill development to real execution: a student's profile informs their roadmap, portfolio, opportunity matches, outreach drafts, and application follow-up. Recommendations explain why they fit and what evidence supports them.

## Operating Context

Students use ORVEX as a responsive web application. India is the default market, locale, and country. The product must support Indian institutions, degrees, academic years, rupee amounts, states, and cities. Remote opportunities accessible from India are in scope. Country, currency, education system, location, and opportunity filters must be configurable so later international expansion does not require country-specific core logic.

## Capabilities and Constraints

- A unified career profile connects the product's discovery, assessment, learning, project, readiness, resume, opportunity, and outreach workflows.
- Authentication and persistence use Supabase Auth and PostgreSQL with row-level security. Users may only access their own private records.
- AI uses backend-only Gemini, OpenRouter, and optional Groq adapters. Paid models are blocked by default. Resume or profile data requires explicit consent before transmission to an external AI provider.
- Deterministic code handles skill matching, eligibility, progress, application status, and explainable readiness indicators.
- Live opportunities must come from configured, legitimate sources. Preserve source, original URL, and last-verified date. Do not invent live listings.
- Outreach is saved as a draft. ORVEX never sends messages or submits applications without an explicit user action.
- Skills remain marked as self-reported until an assessment or evidence verifies them. Projects remain incomplete until student confirmation or evidence.
- The initial infrastructure budget is ₹0/month. Paid AI routing and unapproved paid infrastructure are out of scope.

## Brand Commitments

The name is ORVEX. The tagline is “Your career. Your direction. Your future.” The provided palette is Alabaster `#FAF8F5`, Parchment `#F0EDE6`, Oxford Royal Blue `#0F2557`, Burnished Gold `#C59B27`, and Deep Ink `#181C24`. Headings use Plus Jakarta Sans and body text uses Inter. The interface is premium, light-first, responsive, accessible, and restrained with glass effects.

## Evidence on Hand

- Product requirements and technical constraints are in the user's ORVEX master build brief.
- The current approved responsive ORVEX design file: https://www.figma.com/design/vzcd5oqWc40f3yjVTaceb6/ORVEX---Career-Intelligence-Cockpit. The earlier file link is retained in historical project records.
- No verified student testimonials, employment outcomes, or live opportunity feed were supplied. Do not fabricate them.

## Product Principles

1. A recommendation must say why it fits and what to do next.
2. Students control what profile and resume information they save or share.
3. Learning and opportunity activity must persist in the same career profile.
4. India is a configurable default, not a hard-coded global assumption.
5. Use real opportunity sources and evidence; label unknowns plainly.

## Accessibility & Inclusion

Support keyboard navigation, visible focus, accessible labels, reduced-motion preferences, responsive mobile layouts, and sufficient color contrast. Do not assume all students have the same education system or career starting point.
