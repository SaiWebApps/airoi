# AI ROI Navigator: Rough Engineering Plan

Version 0.1 · December 2026 · Scoping document for contractor bids

This plan accompanies the project deck and the clickable mockup (`prototype.html`, seven screens). Company figures in the mockup are illustrative.

---

## 1. Product summary

A web app that lets a CFO or CEO load financial statements, product plans, or a short description of their business, and works with them to (1) map how the business makes its return as a **ROIC value-driver tree**, (2) break the cost lines into **standard processes** and estimate what each costs today, (3) identify which processes **AI** can improve (skills, RAG, workflows, agents, or process redesign) and by how much, and (4) produce a **stage-gated game plan** with options and trade-offs, ending in a one-page board brief. The interaction model is a tree plus a stream of targeted questions, not a dashboard.

## 2. Scope

The product has two halves:

- **Discovery** (screens 1–4): find the processes where AI can help and estimate what they cost today and what AI could change.
- **Evaluation and planning** (screens 5–7): check readiness, compare buy / configure / build, stage the investment, and produce a board brief.

The evaluation half uses a four-layer framework: SCALE readiness (Layer 0), ROIC decomposition (Layer 1), stage-gate investment (Layer 2) and a decision scorecard with a risk-adjusted discount rate (Layer 3). Scoring rules are in Appendix A.

Design rule throughout: the language model extracts, classifies and explains. It never performs the arithmetic. All costing and scoring is done by deterministic, unit-tested functions.

## 3. Framework stack (the domain model behind the UI)

| # | Layer | Question | Method | Source |
|---|---|---|---|---|
| 1 | Value-driver tree | Where is the return made? | ROIC = NOPAT / Invested Capital, decomposed to revenue, cost and capital drivers | Koller et al., *Valuation* |
| 2 | Process map | Which processes sit behind each line? | Map functions to the APQC Process Classification Framework (cross-industry; 5 levels: category → process group → process → activity → task) | APQC PCF |
| 3 | Process costing | What does each process cost today? | Time-driven ABC: cost = volume × minutes per unit × cost per minute of capacity | Kaplan & Anderson, HBR 2004 |
| 4 | AI fit | Can AI do it, and with which pattern? | Task-level exposure (E0/E1/E2 rubric) + pattern ladder: Classic ML, Skills, RAG, Workflow, Agent, Redesign; prefer the simplest pattern that works | Eloundou et al. 2023; Anthropic, *Building effective agents* |
| 5 | Opportunity tree | Which bets, and what do we test first? | Outcome → opportunities → solutions → assumption tests | Torres, Opportunity Solution Trees |
| 6 | Readiness + staging | Are we ready, and how do we stage the money? | SCALE, stage-gate with explicit gate criteria | Allon (SCALE); Cooper 1990; Appendix A |

Value stream mapping (Lean) is used inside the process drill-down to show steps and waits. The Value Proposition Canvas (Strategyzer) is an optional lens on revenue-side opportunities. Deferred: Wardley maps, Porter value chain, BCG matrix.

## 4. User flow (matches the mockup)

1. **Intake.** Upload PDF/XLSX/PPTX, paste a summary, or look up a public company (SEC XBRL). Show extracted figures with page citations and a confidence label.
2. **Business map.** Render the ROIC tree. Nodes are *stated* (from documents), *estimated* (from answers + peer ratios) or *fog* (peer ratios only). A question card asks the highest-value next question.
3. **Process drill-down.** For a selected function, list APQC processes with volume, minutes and annual cost; user can override any input. Optional value-stream view for one process.
4. **Opportunities.** Opportunity tree under a target outcome (e.g. ROIC +2 pts). Each card: AI pattern, today's cost, savings range, one-time cash, confidence, effort, riskiest assumption. User drafts up to 3.
5. **Trade-offs.** For a drafted opportunity: buy / configure / build with time to value, 3-yr cost, 3-yr savings, lock-in, pros and cons, plus a SCALE readiness chip row and verdict.
6. **Game plan.** Lanes × quarters (POC → Pilot → Scale → Sustain) with gate criteria, spend at risk before Gate 1, run-rate value if all gates pass.
7. **Board brief.** One page: headline, ROIC today vs. if gates pass, phase-1 ask, the moves, stop criteria, what we are not doing. Export PDF.

## 5. Architecture

```
            ┌──────────┐    ┌───────────┐    ┌────────────────┐    ┌──────────────┐
 Docs ────► │  Ingest  │──► │  Extract  │──► │ Business graph │──► │  Plan +      │──► PDF brief
 Summary    │ (files,  │    │ (Claude + │    │ (Postgres)     │    │  brief       │
 Ticker ──► │  XBRL)   │    │ citations)│    └──────┬─────────┘    └──────────────┘
            └──────────┘    └───────────┘           │  ▲
                                         ┌──────────▼──┴──────────┐
                                         │ Question engine (VOI)  │
                                         │ Costing + scoring      │◄── Knowledge base:
                                         │ (pure functions)       │    APQC processes,
                                         └────────────────────────┘    AI pattern library,
                                                                       cost benchmarks
```

### 5.1 Components

**Ingest**
- File upload to object storage (S3-compatible), virus scan, size limits.
- Public companies: SEC EDGAR APIs (`data.sec.gov` company facts / XBRL). Free; requires a descriptive User-Agent and respects rate limits.
- Normalize everything to a **canonical chart of accounts** (revenue, COGS split, SG&A split, working capital lines, fixed assets, tax).

**Extract (LLM)**
- Claude Opus 5.5 reads PDFs natively; use **structured outputs** for the canonical schema and **citations** for page references. (Note: citations and structured outputs can't be combined in one request, so run extraction as two passes or extract with citations and validate the JSON in code.)
- Every extracted figure stores `value`, `unit`, `period`, `source_doc`, `page`, `quoted_text`, `confidence`.
- A human confirmation step in the UI before figures become "stated".

**Business graph (core data model)**
- One graph per engagement. Node types: `Driver` (ROIC, NOPAT, revenue, cost lines, capital lines), `Function`, `Process` (APQC id), `Activity`, `Opportunity`, `Option`, `Move`, `Gate`.
- Every numeric field is a **range** (`low`, `mid`, `high`) plus `confidence` (stated / estimated / fog) and `provenance` (document citation, user answer id, or benchmark id).
- Edges enforce arithmetic: parents equal the sum of children (with an explicit "unexplained" child rather than forcing a fit).

**Question engine (the "game" engine)**
- Ranks candidate questions by expected value of information: `priority(node) = $size × uncertainty_width × ai_fit_prior`, adjusted for how many questions the user has already answered on that branch.
- Question bank is templated per node type and industry (e.g. "How many people handle customer calls, emails and order entry?"), with answer → update rules that narrow ranges.
- LLM is used only to phrase questions in the company's language and to parse free-text answers into structured updates.

**Costing + scoring (pure functions, fully unit-tested)**
- TDABC: `cost_per_minute = loaded_people_cost / productive_minutes`; `process_cost = volume × minutes × cost_per_minute`.
- Opportunity value: `savings = process_cost × addressable_share × automation_rate`, as ranges; one-time cash from working-capital days; ROIC impact recomputed through the tree (no double counting between NOPAT savings and capital release).
- SCALE, risk table and scorecard: implement as specified in Appendix A.
- Same inputs must always give the same outputs. LLMs never compute numbers.

**AI fit + pattern library**
- Knowledge base of process → typical AI patterns, addressable share ranges, typical vendor categories, implementation effort, and gate criteria. Seed it for the first industry from published sources; grow it from each engagement.
- Claude Haiku 5.5 for bulk classification of user processes against APQC and the pattern library; Opus 5.5 for the opportunity rationale and the "riskiest assumption".

**Plan + brief**
- Game plan generated from templates per pattern (POC scope, gate metrics, typical durations), then edited by the user.
- Board brief rendered as HTML → PDF (headless Chromium).

### 5.2 Suggested stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js (App Router) + React + TypeScript + Tailwind | Mature ecosystem; large hiring pool |
| Tree rendering | React Flow (interactive) or d3-hierarchy (custom layout) | Mature, handles pan/zoom and custom nodes |
| Backend | Next.js route handlers, or a separate Python FastAPI service for costing/scoring if contractors prefer | Scoring is easy to test in either |
| Database | Postgres (Supabase or Neon); JSONB for node attributes | Relational + flexible |
| Storage | S3-compatible bucket, encrypted at rest | Documents |
| LLM | Anthropic API: Claude Opus 5.5 (`claude-opus-5-5`), Claude Haiku 5.5 (`claude-haiku-5-5`) | PDF input, citations, structured outputs, prompt caching |
| Auth | Clerk or Supabase Auth; SSO (SAML) in Phase 3 | Enterprise buyers will ask |
| PDF | Headless Chromium (Puppeteer/Playwright) | WYSIWYG brief |
| Analytics | PostHog | Funnel: time to first opportunity, drop-off per step |

### 5.3 LLM cost estimate (per full session)

List prices (Anthropic API, as of Dec 2026): Opus 5.5 $4 input / $20 output per million tokens; Haiku 5.5 $0.10 / $0.50. Cache reads on Opus 5.5 are $0.20 per million.

| Step | Assumption | Est. cost |
|---|---|---|
| Read a 100-page annual report | ~150K input tokens once, ~10K output | ~$0.80 |
| ~30 question turns | 150K-token document read from cache each turn (~$0.03), plus ~5K new input and ~1K output | ~$2.10 |
| Classification | ~200 processes on Haiku | < $0.05 |
| Opportunities, trade-offs, brief | ~60K input, ~25K output | ~$0.75 |
| **Total** | Plus retries and headroom | **≈ $3–8** |

Model spend is small relative to hosting and support. The main adoption barrier is data security (Section 6).

## 6. Security and data handling (gating for CFO adoption)

- No training on customer data (Anthropic commercial API terms). Document this prominently.
- Encryption in transit and at rest; per-tenant isolation; signed URLs for files; documents deleted on request and after a retention window.
- Audit log of every figure change (who, when, from what to what).
- Support "summary only" and "public filings only" modes for cautious users.
- Roadmap: SSO, SOC 2 Type I → II, optional regional data residency.

## 7. Phases

| Phase | Duration | Scope | Exit criteria |
|---|---|---|---|
| 0 · Validate | ~3 weeks | Test `prototype.html` with 5–8 CFOs; pick first industry; finalize data model and question bank v1 | ≥5 CFOs complete the walkthrough; top objections logged; data model signed off |
| 1 · MVP | ~12 weeks | Intake (upload + summary + EDGAR), extraction with citations, ROIC tree, question engine, process costing for 2–3 functions, opportunity tree, trade-offs, game plan, board brief PDF, single-user accounts | Success measures in §9 met on 3 pilot companies |
| 2 · Evaluate | ~8 weeks | SCALE, risk table and scorecard per Appendix A; multi-user collaboration (CFO + FP&A); versioned scenarios; benchmark library v1 | Grades agree with expert review on 8 reference companies |
| 3 · Integrate | Ongoing | Read-only ERP/GL connectors (e.g. NetSuite, QuickBooks); SSO; SOC 2; more industries | Driven by sales pipeline |

### Phase 1 sprint outline (2-week sprints)

1. Repo, auth, file upload, canonical schema, EDGAR import, tree rendering with static data.
2. Extraction pipeline with citations + confirmation UI; tree driven by real data.
3. Graph engine with ranges, confidence and provenance; question engine v1 with 25–40 templated questions.
4. APQC mapping for first industry; TDABC costing UI with overrides; value-stream view.
5. Pattern library v1; opportunity generation and tree; draft-3 mechanic; trade-off cards.
6. Game plan, board brief PDF, analytics, hardening, pilot onboarding.

## 8. Team and rough budget

| Role | Load |
|---|---|
| Tech lead / full-stack | Full time |
| Frontend engineer with data-visualization experience | Full time |
| AI engineer (extraction, evals, prompting) | Full time |
| Product designer | Half time |
| FP&A / finance advisor (question bank, sanity checks) | ~1 day a week |
| Product owner | Client |

Rough budget for Phases 0–1: **$200–340K** at blended contractor rates of $100–175/hour. This is an assumption to calibrate with 2–3 bids, not a quote.

## 9. Acceptance criteria for the MVP (proposed)

- Upload to first costed opportunity in **under 20 minutes** for a test user.
- **≥70%** of test CFOs say the top-3 list is "right or close".
- **≥50%** would forward the board brief with no edits.
- Process cost estimates within **±30%** of the client's own numbers on 3 pilots.
- 100% of figures in the brief trace to a citation, an answer, or a named benchmark.
- Costing and scoring functions at ≥90% unit-test coverage; identical inputs produce identical outputs.
- Extraction eval: ≥95% exact match on 20 hand-labelled filings for the canonical lines.

## 10. Evaluation and quality

- **Extraction eval set:** 20 SEC filings with hand-labelled canonical lines.
- **Opportunity eval:** for 3–5 reference companies, an expert-written list of opportunities; measure overlap and rank correlation.
- **Red-team for false precision:** check that wide uncertainty is never shown as a single number.

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Financial statements don't reveal processes | Question engine + peer ratios + explicit "unexplained" nodes; ranges not points |
| LLM-invented numbers | Deterministic math; citations on extraction; provenance on every figure |
| CFOs won't upload sensitive data | Summary-only and public-filings modes; no-training terms; security roadmap |
| Thin benchmarks at launch | One industry first; seed from published data; improve from each engagement |
| APQC PCF licensing for commercial use | Confirm terms with APQC early; fall back to an in-house process library |
| Gamification reads as unserious | Quiet mechanics (fog, progress, gates); no points or badges; test tone in Phase 0 |
| Scope creep into a generic BI tool | No dashboards; one summary view (the brief) generated from the tree |

## 12. Open decisions (to be settled in Phase 0)

1. **First industry.** Recommended: B2B distribution or business services (heavy back office, well-understood processes).
2. **Go-to-market:** self-serve, or advisor-led through executive-education and consulting partners. This changes how much onboarding the product must do on its own.
3. **Data posture:** cloud with strict no-training terms, or customer-hosted.
4. **Product name.** "AI ROI Navigator" is a working title.

## 13. Sources

- MIT NANDA, *The GenAI Divide: State of AI in Business 2025*, reported by [Fortune, Aug 18 2025](https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo/)
- McKinsey, [*The State of AI in 2026: On the road to ROI*](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai)
- Anthropic, [Economic Index report, January 2026](https://www.anthropic.com/research/anthropic-economic-index-january-2026-report)
- Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents); [Agent Skills](https://www.anthropic.com/news/skills)
- Eloundou et al., [GPTs are GPTs](https://arxiv.org/abs/2303.10130) (2023)
- Kaplan & Anderson, [Time-Driven Activity-Based Costing](https://hbswk.hbs.edu/item/rethinking-activity-based-costing), HBR (2004)
- APQC, [Process Classification Framework](https://www.apqc.org/pcf-pdf)
- Torres, [Opportunity Solution Trees](https://www.producttalk.org/opportunity-solution-tree/)
- Strategyzer, [Value Proposition Canvas](https://strategyzer.com/canvas/value-proposition-canvas)
- SEC, [EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- Krishnan, Gandhi & Hepp, *A Multi-Layer Framework for Evaluating the Return on Investment of AI Projects*, The Wharton School (2026)

## Appendix A. Evaluation scoring rules

### A.1 SCALE readiness (Layer 0)

Five dimensions, each scored Tailwind (1), Qualified Tailwind (0.5) or Headwind (0).

| Dimension | Core question | Example signals |
|---|---|---|
| Scalability | Do revenues grow faster than costs, and is there urgency to grow? | Revenue vs. cost growth; gross-margin trend; market growth |
| Constraints | What will the initiative need that the organization lacks, and is the fix clear? | Data quality; legacy integration; compliance; talent gaps |
| Alignment | Does the initiative serve the core value proposition? | Core vs. peripheral; addresses a known weakness |
| Leadership | Are the people, structure and sponsorship in place to execute? | Named executive owner; AI governance; change-management record |
| Efficiency | Is there a predictable path to profitability? | Rule of 40 score; unit economics; path to breakeven |

| Total score | Signal | Meaning |
|---|---|---|
| 4.0–5.0 | Go | Proceed to financial analysis |
| 3.0–3.5 | Conditional go | Proceed; treat headwinds as gate conditions |
| 2.0–2.5 | Not yet | Close readiness gaps before committing capital |
| 0–1.5 | No-go | Investment is premature |

### A.2 Risk-adjusted discount rate

Base rate 10%. Each of eight categories is scored Low / Medium / High and adds basis points (use the midpoint of each range in the MVP). Total range roughly 12% to 36%.

| # | Category | Low (bp) | Medium (bp) | High (bp) |
|---|---|---|---|---|
| 1 | Data | 50–100 | 150–250 | 300–400 |
| 2 | Model & technical | 50–100 | 150–250 | 400–550 |
| 3 | Inference cost scaling | 25–75 | 150–225 | 275–350 |
| 4 | Organizational readiness | 50–100 | 150–250 | 300–400 |
| 5 | Regulatory & compliance | 25–75 | 100–175 | 225–325 |
| 6 | Competitive & obsolescence | 25–75 | 125–200 | 275–375 |
| 7 | Vendor & platform dependency | 25–75 | 150–250 | 350–450 |
| 8 | Talent & capability | 25–75 | 125–200 | 250–325 |

**Linked pair (categories 2 and 7):** a build choice raises model risk and lowers vendor risk; buy or partner does the reverse. The trade-off screen must show both paths side by side.

### A.3 Decision scorecard (Layer 3)

Inputs: SCALE tailwind count, ROIC sustainability signal (Strong / Moderate / Weak, from whether unit economics are proven), and the risk-adjusted rate.

| Grade | SCALE profile | Risk-adjusted rate | Recommendation |
|---|---|---|---|
| A | 4+ tailwinds, headwinds manageable | Below 21% | Invest; monitor gate conditions |
| B+ | 3–4 tailwinds, 1–2 material headwinds | 21–23% | Invest with specific mitigations |
| B | 3+ tailwinds, significant but understood headwinds | 22–24% | Invest selectively; resolve the key uncertainty before scaling |
| B− | 3 tailwinds, material headwinds | 23–26% | Invest cautiously; fix structural risks first |
| C+ | 2 tailwinds, significant headwinds | Above 24% | Invest steadily; manage concentration risk |
| C or below | Fewer than 2 tailwinds, or a critical unresolved headwind | Above 26% | Delay or restructure |

Bands overlap on purpose: the ROIC signal separates adjacent grades (for example A vs. B+ at four tailwinds). A grade that disagrees sharply with its rate band must carry a written justification in the brief.

### A.4 Stage gates

| Gate | Transition | Test |
|---|---|---|
| Gate 1 | POC → Pilot | Technical feasibility: does the AI hit the target accuracy on a representative sample? |
| Gate 2 | Pilot → Scale | Business value: does the pilot move the target metric enough to justify full rollout? |
| Gate 3 | Scale → Sustain | Operations: can the organization run, monitor, retrain and govern it at full scale? |
