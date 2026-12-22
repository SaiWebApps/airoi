# AI ROI Navigator: Rough Engineering Plan

Version 0.2, December 2026. Scoping document for contractor bids.

Read this with the project deck and `prototype.html`, a working prototype that opens in any browser. The prototype shows how the product should behave. Its company, Halden Supply, is invented, and so are its cost and savings figures.

## 1. What we are building

A web app for a CFO or other senior executive. They bring financial statements, a product plan or a few sentences about the business. The app breaks the business down with them, finds processes worth changing, prices each one as it runs today, tests whether AI fits, and turns the picks into a step-by-step plan.

The whole session happens on one tree. It starts as a single box, the business, and ends as the plan. There are no dashboards.

Two rules hold everywhere:

- **Every number has a source.** It comes from a document, an answer or a named estimate, and the executive can correct it.
- **The language model never does the arithmetic.** It reads documents, phrases questions and sorts work into types. Tested code does every calculation.

## 2. The session, step by step

| # | Step | What the app must do | In the prototype |
|---|---|---|---|
| 1 | Bring what you have | Read statements, a product plan or a summary. Say back what it understood in one editable paragraph. | Reading is simulated. Statements and plan use sample data. Revenue, headcount and payment days are read from typed text. |
| 2 | Pick what to win | Margin, growth, cash or speed. The goal picks the first branch and weights later suggestions. | Works |
| 3 | Break the business down | Ask one question per branch. Each answer opens the next level. Suggest where to dig next, but let the executive go anywhere. Accept "I don't know". | Works, with a fixed tree for one distributor |
| 4 | Price a process | Show volume, minutes, hourly cost, errors and waiting time. Every input can be corrected or sent to a colleague. | Works. The colleague's reply is simulated. |
| 5 | Test it for AI | Five yes/no questions, each with a suggested answer and a reason. Show cost today beside cost with AI, including setup and running costs. | Works |
| 6 | Explore other branches | Keep chosen moves in view. Say when more digging is unlikely to beat them. | Works |
| 7 | Build the plan | Set budget, teams and risk appetite. Choose buy, set up or build for each move. Show shared groundwork and moves that don't fit. | Works |
| 8 | Face the challenge | Attack the plan with likely failures. The executive answers or accepts the risk. | Works, with up to four challenges |
| 9 | Leave with the steps | Owner, first 30 days, test, and what to do on a pass or a miss. A board page from the same data. Later, record results and update the plan. | Works. Results are clicked in. |

## 3. Frameworks behind the tree

| Where | Framework | Why this one |
|---|---|---|
| Overhead, delivery costs, cash | ROIC tree | Every dollar is either profit or capital, so the branches add up. |
| What customers pay for | Value map (Value Proposition Canvas) | Statements don't show why customers leave. This branch starts from what they want and what gets in the way. |
| Below each cost or customer branch | Process map | Statements stop at line items. AI changes processes. |
| Price of a process | Time-driven activity-based costing | Needs only volume, minutes and cost per hour, which an executive can check. |
| AI test | Simplest option first | Agents cost more and fail in more ways, so the test tries stopping the work and plain rules before them. |
| Plan | Staged tests with pass and miss branches | Money is released after a test. |

Value stream mapping informs the row of steps and the waiting time shown for each process. The APQC Process Classification Framework is a candidate source for process names. Its commercial licence terms must be checked before use.

### The AI test

| Order | Question | If the answer ends the test | Result |
|---|---|---|---|
| 1 | Should this work exist at all? | No | Stop doing it, or redesign it |
| 2 | Can a fixed rule or formula do it? | Yes | Ordinary automation, no AI |
| 3 | Do the steps change every time? | Yes | An agent in a harness: limits on what it can open, what it can change, and when it must stop and ask |
| 4 | Is it several steps in a row? | Yes | An AI workflow |
| 5 | Does it need the company's own records? | Yes | RAG |
| | | No | A skill |

A move that costs more than it saves, or takes longer than 24 months to pay back, is shown with the advice to leave it alone.

## 4. Architecture

```
Documents, summary, public filings
        |
   Read and extract  (language model, with page references)
        |
   Business tree  <----  Library: processes, questions, factors
        |            ^
   Question engine --+
        |
   Calculation engine  (plain tested code)
        |
   Plan, challenge, steps, board page
```

### 4.1 Parts

**Read and extract.** Accept PDF, XLSX, PPTX and pasted text. Public companies can start from SEC EDGAR data. Map every figure to one standard set of accounts. Store the value, period, file, page and quoted text. Nothing counts as confirmed until the executive accepts it.

**Business tree.** One tree per engagement. Node types are branch, process and dead end. Every number carries a low, middle and high value, a status (confirmed or estimated) and a source. Children must add up to their parent, with an "other" child where they don't.

**Question engine.** Suggests the next branch by likely yearly gain, weighted by the chosen goal. The production version should also weight by how uncertain the number is. Questions are written and reviewed per industry. The model may adapt the wording to the company and turn free-text answers into structured ones.

**Calculation engine.** Pure functions with the same output for the same input. Rules are in Appendix A. The prototype's version is about 90 lines of JavaScript inside `prototype.html` and can serve as the reference for tests.

**Library.** For each process: steps, usual minutes, common leaks, suggested test answers, first 30 days, pass mark and fallback. The prototype has 18 for a distributor. Cost and savings factors must be replaced with sourced ranges before any real customer sees them.

**Challenge round.** Challenges are chosen from the plan itself: low adoption on the largest move, freed hours that never become savings, late groundwork, a builder leaving, a vendor raising prices. The moves stay fixed during the round, so the cost of each answer is visible.

**Colleague questions.** A link that lets one person answer one question without an account. The reply updates the tree and records who answered.

### 4.2 Suggested stack

| Layer | Choice | Why |
|---|---|---|
| Front end | React and TypeScript | Large hiring pool |
| Tree | Custom layout on HTML and SVG, as in the prototype, or React Flow | Large process panels sit inside the tree, which rules out most chart libraries |
| Back end | TypeScript, or Python for the calculation engine | Either is easy to test |
| Database | Postgres | The tree is relational, with some flexible fields |
| Files | Encrypted S3-compatible storage | |
| Language model | Claude Opus 5.6 for reading and wording, Claude Haiku 5.5 for sorting | Reads PDFs and cites pages |
| Sign-in | A hosted service, with SSO in phase 3 | |

Anthropic's API does not combine citations with structured output in one request. Plan for two passes, or check the structure in code.

### 4.3 Model cost per session

List prices in December 2026 per million tokens: Opus 5.6 is $4 in and $20 out, with cached reads at $0.20. Haiku 5.5 is $0.10 in and $0.50 out.

| Step | Assumption | Estimate |
|---|---|---|
| Read a 100-page report | 150K tokens in, 10K out | $0.80 |
| 30 question turns | Report read from cache, 5K new in and 1K out per turn | $2.10 |
| Sort about 200 processes | Haiku | Under $0.05 |
| Wording for the plan and board page | 60K in, 25K out | $0.75 |
| **Total with retries** | | **$3 to $8** |

## 5. Security

- Encrypt data in transit and at rest, and keep each customer's data separate.
- Use a model contract that rules out training on customer data.
- Delete documents on request and after a set period.
- Log every change to a figure: who, when, old value, new value.
- Allow a session with only a summary or public filings, for customers who won't upload.
- Plan for SSO and SOC 2 before selling to large companies.

## 6. Phases

| Phase | Length | Scope | Done when |
|---|---|---|---|
| 0. Validate | 3 weeks | Put the prototype in front of 5 to 8 CFOs. Choose the first industry. Agree the library format. | At least 5 finish a session, and their objections are written down |
| 1. First version | 12 weeks | All nine steps for one industry, with real document reading, saved sessions and PDF export | The measures in section 8 are met with 3 pilot companies |
| 2. Evaluate | 8 weeks | Readiness check, risk-adjusted rate and investment grade (Appendix B). Several people per session. Compare saved versions. | Grades match expert review on 8 companies |
| 3. Connect | Ongoing | Read-only links to accounting systems, SSO, SOC 2, more industries | Set by customer demand |

### Phase 1 in two-week sprints

1. Sign-in, file upload, standard accounts, the tree with fixed data.
2. Document reading with page references, and the editable read-back.
3. Question engine, saved answers, suggestions by goal.
4. Process pricing, the AI test, colleague questions.
5. Plan, options, shared groundwork, the challenge round.
6. Steps, results, board page, PDF export, pilot set-up.

## 7. Team and budget

| Role | Load |
|---|---|
| Tech lead, full stack | Full time |
| Front-end engineer with interactive graphics experience | Full time |
| AI engineer for reading, wording and quality checks | Full time |
| Product designer | Half time |
| Finance adviser for the library and questions | 1 day a week |
| Product owner | Client |

Working budget for phases 0 and 1: **$200K to $340K**, assuming blended rates of $100 to $175 an hour. This is an assumption to test against two or three bids.

## 8. Acceptance measures for the first version

- A test user reaches a first priced process within 10 minutes and a finished plan within 45.
- At least 70% of test CFOs call their top three moves right or close.
- At least half would send the board page on without edits.
- Process costs land within 30% of the company's own figures at 3 pilots.
- Every figure on the board page traces to a document, an answer or a named estimate.
- At least 95% of standard account lines are read correctly on 20 hand-checked filings.
- Changing any answer updates every number that depends on it, on every screen.
- The session works by keyboard and on a phone.

## 9. Risks

| Risk | Response |
|---|---|
| Statements don't show processes | Questions fill the gap, and estimates stay marked until confirmed |
| Savings factors are wrong | Publish the source of each factor, show ranges, and update them from test results |
| The model invents figures | Page references on every extracted figure, and no arithmetic by the model |
| CFOs won't upload | Summary-only and public-filing sessions |
| Freed hours never become savings | The challenge round asks the question directly, and the board page states the answer |
| The game feels unserious | Choices, unlocks and challenges only. No points or badges. Test the tone in phase 0. |
| APQC licence doesn't allow this use | Write our own process library |

## 10. Decisions to settle in phase 0

1. **First industry.** Recommended: distribution, because the prototype's library already covers it.
2. **Who runs the session.** The prototype assumes an executive alone, for about 30 minutes. An adviser in the room would change steps 3 and 8 most.
3. **Where data lives.** Our cloud, or the customer's.
4. **Name.** AI ROI Navigator is a working title.

## 11. Sources

- MIT NANDA, *The GenAI Divide: State of AI in Business 2025*, reported by [Fortune, Aug 18 2025](https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo/)
- McKinsey, [*The State of AI in 2026: On the road to ROI*](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai)
- Anthropic, [Economic Index report, January 2026](https://www.anthropic.com/research/anthropic-economic-index-january-2026-report)
- Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents); [Agent Skills](https://www.anthropic.com/news/skills)
- Eloundou et al., [GPTs are GPTs](https://arxiv.org/abs/2303.10130) (2023)
- Kaplan & Anderson, [Time-Driven Activity-Based Costing](https://hbswk.hbs.edu/item/rethinking-activity-based-costing), HBR (2004)
- APQC, [Process Classification Framework](https://www.apqc.org/pcf-pdf)
- Torres, [Opportunity Solution Trees](https://www.producttalk.org/opportunity-solution-tree/)
- Strategyzer, [Value Proposition Canvas](https://strategyzer.com/canvas/value-proposition-canvas)
- Anthropic, [API pricing](https://platform.claude.com/docs/en/about-claude/pricing), read December 2026
- SEC, [EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- Krishnan, Gandhi & Hepp, *A Multi-Layer Framework for Evaluating the Return on Investment of AI Projects*, The Wharton School (2026)

## Appendix A. Calculation rules

These are the rules the prototype uses. The factors are placeholders.

| Result | Rule |
|---|---|
| Labour cost a year | Monthly volume × 12 × minutes each ÷ 60 × cost per hour |
| Cost today | Labour cost + yearly leak (errors, missed discounts, lost sales) |
| Minutes after | For each step AI helps with: minutes × (1 − savings factor for that type of AI). Other steps stay the same. |
| Approval penalty | If mistakes would not be noticed cheaply, a person approves each item and the savings factor falls by 30% |
| Running cost | Yearly volume × cost per item + yearly upkeep |
| Yearly saving | Labour saved + leak saved − running cost |
| Payback in months | Setup cost ÷ yearly saving × 12 |
| One-time cash | Days of payment saved × revenue ÷ 365, or share of stock released × stock |
| ROIC | Profit after tax ÷ (stock + unpaid invoices − owed to suppliers + plant) |

| Type | Setup | Weeks | Cost per item | Yearly upkeep | Risk |
|---|---|---|---|---|---|
| Stop doing it | $5K | 1 | none | none | 1 |
| Ordinary automation | $60K | 6 | $0.005 | $12K | 1 |
| Skill | $30K | 3 | $0.03 | $10K | 1 |
| RAG | $100K | 8 | $0.05 | $28K | 2 |
| AI workflow | $150K | 10 | $0.06 | $36K | 2 |
| Agent in a harness | $240K | 16 | $0.25 | $60K | 3 |

| Option | Setup | Running cost | Weeks | Saving | Risk |
|---|---|---|---|---|---|
| Buy a tool | × 0.6 | × 1.9 | × 0.6 | × 0.92 | same |
| Set up what we own | × 1 | × 1 | × 1 | × 1 | same |
| Build our own | × 2.2 | × 0.8 | × 1.8 | × 1.05 | + 1 |

**Scheduling.** Moves are placed in the executive's order. Each goes to the first free team, after any groundwork it needs. Groundwork is paid for once and shared. A move is left off if it exceeds the budget, the risk limit (careful 2, balanced 3, bold 4) or a 52-week year. Tests last 8, 4 or 2 weeks for careful, balanced and bold. Savings build up over six weeks after a test ends. A missed test counts 35% of the saving.

## Appendix B. Evaluation rules for phase 2

### B.1 SCALE readiness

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

### B.2 Risk-adjusted discount rate

Base rate 10%. Each of eight categories is scored Low / Medium / High and adds basis points (use the midpoint of each range to start). Total range roughly 12% to 36%.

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

**Linked pair (categories 2 and 7):** a build choice raises model risk and lowers vendor risk; buy or partner does the reverse. The options in step 7 must show both sides.

### B.3 Decision scorecard

Inputs: SCALE tailwind count, ROIC sustainability signal (Strong / Moderate / Weak, from whether unit economics are proven), and the risk-adjusted rate.

| Grade | SCALE profile | Risk-adjusted rate | Recommendation |
|---|---|---|---|
| A | 4+ tailwinds, headwinds manageable | Below 21% | Invest; monitor gate conditions |
| B+ | 3–4 tailwinds, 1–2 material headwinds | 21–23% | Invest with specific mitigations |
| B | 3+ tailwinds, significant but understood headwinds | 22–24% | Invest selectively; resolve the key uncertainty before scaling |
| B− | 3 tailwinds, material headwinds | 23–26% | Invest cautiously; fix structural risks first |
| C+ | 2 tailwinds, significant headwinds | Above 24% | Invest steadily; manage concentration risk |
| C or below | Fewer than 2 tailwinds, or a critical unresolved headwind | Above 26% | Delay or restructure |

Bands overlap because the ROIC signal separates adjacent grades (for example A vs. B+ at four tailwinds). A grade that disagrees sharply with its rate band must carry a written justification in the brief.

### B.4 Stage gates

| Gate | Transition | Test |
|---|---|---|
| Gate 1 | POC → Pilot | Technical feasibility: does the AI hit the target accuracy on a representative sample? |
| Gate 2 | Pilot → Scale | Business value: does the pilot move the target metric enough to justify full rollout? |
| Gate 3 | Scale → Sustain | Operations: can the organization run, monitor, retrain and govern it at full scale? |
