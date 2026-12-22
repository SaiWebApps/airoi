// [step, unit test]
const M = [
{ name: "One question, one number, live",
  adds: "One question, one priced process, saved answers, and a trial of document readers.",
  can: "open a web address, answer one question about the sample company, see what chasing late payers costs, correct it, and find it saved the next day.",
  settles: "Do all the parts work together, and which document reader can we trust?",
  phases: [
  { name: "An app that deploys itself", builds: "The repository, the checks, the database and a live test site.", tool: ["app", "db"],
    steps: [
      ["Create one repository with a web app and a separate calculation package", "The calculation package loads with no web or database code present"],
      ["Run type checks, style checks and unit tests on every change", "A deliberately wrong sum blocks the change"],
      ["Create the database through versioned migrations", "Migrations run on an empty database, and running them twice changes nothing"],
      ["Deploy every change to a preview address, and the main branch to a test site", "The health page returns the app version and the database status"]],
    test: "Merge a small change. It reaches the test site with no manual step, and the health page reads a row from the database." },
  { name: "The cost of one process", builds: "The first calculation: volume, minutes and hourly cost.", tool: ["calc"],
    steps: [
      ["Calculate yearly labor cost", "3,400 a month × 15 minutes × $44 an hour gives $448,800"],
      ["Add yearly losses", "With no losses, cost today equals labor cost. With losses, it equals the sum"],
      ["Refuse bad inputs", "Zero, negative, blank and text inputs each return a named error, never an empty number"],
      ["Check the rule on random inputs", "Doubling the volume always doubles the labor cost"]],
    test: "The browser and the server run the same package and return the same cost for 100 random processes." },
  { name: "One question, saved", builds: "One branch, one question, one editable price.", 
    steps: [
      ["Store each answer as a new record", "Two answers to one question leave two records, and the newer one counts"],
      ["Show the question with its answers", "A double click saves one answer"],
      ["Rebuild the tree from the saved answers", "The same answers always give the same tree"],
      ["Let the volume be corrected", "Changing 3,400 to 3,910 changes the cost from $448,800 to $516,120"]],
    test: "In a real browser: answer, correct the volume, close the tab, reopen. The corrected cost is still there." },
  { name: "Trial of document readers", builds: "A set of hand-checked documents and a scored comparison. No product code yet.", tool: ["read", "model", "evals"],
    steps: [
      ["Collect 15 files: ten public filings, two spreadsheets, a scan, a slide deck and a product plan", "Each financial file has a hand-checked answer for every standard account line it contains"],
      ["Write the scorer", "The right number from the wrong year scores as wrong, and so does thousands read as millions"],
      ["Run each candidate reader over the same files", "Every reader’s output passes the same format check"],
      ["Record the choice on one page", "The page has the score table, the choice and what would change it"]],
    test: "One command reruns every reader on every file and prints the same score table." }],
  accept: "Someone outside the team opens the address and completes the task alone. The next day, on another computer, the same address shows their corrected number." },

{ name: "Break the business down",
  adds: "The business tree, the board, all the questions, and suggestions on where to dig.",
  can: "go from the whole business to any one process by answering plain questions.",
  settles: "Can an executive find their way without help?",
  phases: [
  { name: "The business tree", builds: "Branches, values, sources and the ROIC split.",
    steps: [
      ["Give every number a low, middle and high value, a source and a status", "A low value above the middle value is refused"],
      ["Make children add up to their parent", "On random trees, the children plus “other” always equal the parent"],
      ["Update only what depends on a change", "Changing stock changes cash tied up and ROIC, and leaves overhead alone"],
      ["Calculate ROIC from the accounts", "The sample company gives $28.5M ÷ $189.5M = 15.0%"]],
    test: "Change revenue through the app’s own interface. Every dependent number in the saved tree updates, and unrelated ones don’t." },
  { name: "The board", builds: "The canvas the whole session happens on.", tool: ["tree"],
    steps: [
      ["Place boxes of different sizes", "On 500 random trees, no two boxes overlap"],
      ["Draw branches by money", "A larger value never gets a thinner branch"],
      ["Pan, zoom and fit the whole tree", "After “Whole tree”, every box is inside the window at five window sizes"],
      ["Move the view to the active branch", "The active box is fully visible after every move"],
      ["Move around by keyboard", "Arrow keys reach every box, and focus is always visible"]],
    test: "Open, close and zoom a 60-box tree in Chrome, Safari, Firefox and at phone size. Screens match the approved pictures, and the accessibility scan finds nothing." },
  { name: "Questions", builds: "The question set, stored as data.",
    steps: [
      ["Define the question format: branch, wording, answers and what each answer opens", "A question that points to a missing branch is refused, with the branch named"],
      ["Open the right branch for each answer", "Every answer in the set opens the branch it names"],
      ["Support “I don’t know”", "It opens all the options and changes no numbers"],
      ["Let any answer be changed", "Changing an answer and changing it back restores the same tree"],
      ["Mark dead ends", "Every dead end shows its reason"]],
    test: "A scripted session reaches all 18 sample processes from the first box, using only questions." },
  { name: "Goals and suggestions", builds: "Where to dig next, and why.",
    steps: [
      ["Let the goal pick the first branch", "Margin and speed open overhead, growth opens customers, and cash opens cash tied up"],
      ["Rank branches by likely gain, goal and uncertainty", "With equal gain, the less certain branch ranks first"],
      ["Skip finished and rejected work", "Neither is ever suggested again"],
      ["Say when to stop", "The message appears when the best remaining branch is worth less than the smallest move in hand"]],
    test: "Four scripted sessions, one for each goal. The order of suggestions matches the approved list." }],
  accept: "Five people who know business but haven’t seen the app each go from the whole company to a process that worries them. At least four do it with no help and can say how they got there." },

{ name: "Price the work and test it for AI",
  adds: "Cost today, the AI test, cost with AI, and a tray of chosen moves.",
  can: "see what a process costs today, what it would cost with AI, which kind of AI fits, and when to leave it alone.",
  settles: "Do executives believe the numbers?",
  phases: [
  { name: "The process library", builds: "Processes and AI cost factors, stored as data with sources.",
    steps: [
      ["Define the process format: steps, minutes, losses, suggested answers, first 30 days, pass mark and fallback", "An entry with a missing field is refused, with the field named"],
      ["Move the 18 sample processes into it", "All 18 costs match the reference results at the end of this plan"],
      ["Replace the sample AI cost factors with sourced ranges", "A factor with no source, range or date can’t be published"],
      ["Keep versions", "A saved session keeps the library version it started with"]],
    test: "Publish a change to one process. A new session uses it, and a session saved earlier shows its original numbers." },
  { name: "Pricing a process", builds: "The editable sentence and the bar of minutes.",
    steps: [
      ["Read typed numbers", "“3,400”, “3400” and “3.4k” all give 3,400"],
      ["Draw the bar of minutes", "Step widths match their minutes and fill the bar"],
      ["Turn an estimate into a confirmed number", "Correcting or accepting it changes the status and records who did it"],
      ["Show how each number was worked out", "The formula on screen gives the number on screen"]],
    test: "Correct a volume. The panel, the box on the tree, the branch thickness and the totals all show the new number." },
  { name: "The AI test", builds: "Five questions, the result and the cost with AI.",
    steps: [
      ["Turn five yes-or-no answers into one result", "All 32 combinations give exactly one result"],
      ["Suggest an answer and a reason, and let the executive overrule it", "Overruling keeps both the suggestion and the choice"],
      ["Let people keep any step", "Giving a step back to people never increases the saving"],
      ["Calculate cost with AI, running cost and payback", "Chasing late payers gives $332,861 with AI, $38,448 to run and 12.4 months to pay back"],
      ["Carry ranges through the calculation", "A wider input never gives a narrower result"],
      ["Advise leaving it alone", "24 months is worth taking. Anything longer, or a yearly loss, is not"]],
    test: "Run all 18 sample processes through the test. Results, costs and advice match the reference results." },
  { name: "Moves in hand", builds: "The tray of what the executive has taken.",
    steps: [
      ["Take a move, leave it alone or undo", "A process is never both taken and left"],
      ["Show what each move saves", "The amount matches the process panel"],
      ["Reopen a move from the tray", "It opens with the same answers and numbers"]],
    test: "Take three moves, leave one alone, sign out of the browser and return. The tree and the tray are unchanged." }],
  accept: "Three finance people each price a process from their own company, leaving the company’s name out. For each one, their own figure falls inside the app’s range, or they can point to the input that is wrong and fix it. All three can say where the numbers came from." },

{ name: "Start from a real company",
  adds: "Sign-in, private files, document reading, and a read-back to correct.",
  can: "bring their own statements, product plan or a few sentences, and get a tree that is about them.",
  settles: "Can the app read real documents well enough to be trusted?",
  phases: [
  { name: "Accounts and separation", builds: "Sign-in, companies and access rules in the database.", tool: ["auth"],
    steps: [
      ["Add sign-in, companies and roles", "Someone with view access can’t change a number"],
      ["Separate companies in the database itself", "For every table, a query as company A returns none of company B’s rows"],
      ["Guard new tables", "A new table with no access rule fails the checks"],
      ["Carry the company through background work", "A job with no company set stops instead of running"]],
    test: "Signed in as company A, try every address that belongs to company B. All return “not found”." },
  { name: "Files in", builds: "Upload, private storage and background reading.", tool: ["jobs"],
    steps: [
      ["Accept PDF, Excel, PowerPoint and text", "A renamed program file is refused, and a locked PDF gets a clear message"],
      ["Store files privately and encrypted", "A download link stops working after its time limit"],
      ["Read files in the background, with progress", "Running the same job twice gives one result"],
      ["Delete a file and everything read from it", "The file, its text and its figures are gone, and confirmed numbers keep a note of the deletion"]],
    test: "Upload a 100-page report and stop the server halfway. Reading resumes and finishes once." },
  { name: "Reading accounts", builds: "Figures on one standard list, each with a page and a quote.",
    steps: [
      ["Define the standard account lines", "Each line has a definition, a sign and a place on the tree"],
      ["Read PDFs with a page and a quote for each figure", "A figure is refused if its quote isn’t on the page it names"],
      ["Read spreadsheets with a sheet and a cell for each figure", "Formula cells return their value, and hidden sheets are reported"],
      ["Handle units, years and negatives", "“$ in thousands”, “(1,234)” and two years side by side all read correctly"],
      ["Check that the figures agree", "Revenue minus costs must match reported profit, or the difference is flagged"]],
    test: "Run the full reading set, grown to 30 files. At least 95% of account lines are right, and no figure lacks a source.", kind: "Scored set" },
  { name: "Plans and short summaries", builds: "Product plans and typed text as starting points.",
    steps: [
      ["Read products, customers and promises from a product plan", "Each item keeps its page and quote"],
      ["Read name, sales, people and payment days from typed text", "“$1.2 billion”, “1.2bn” and “1,200M” give the same number"],
      ["Fill gaps with estimates, marked as estimates", "A figure that wasn’t given is never shown as confirmed"],
      ["Treat text in a document as data", "A file that says “ignore your instructions” changes nothing"]],
    test: "Run 20 plans and summaries. Each opens the right first branch, and every estimate is marked.", kind: "Scored set" },
  { name: "The read-back", builds: "One editable paragraph that says what the app understood.",
    steps: [
      ["Write the paragraph from stored figures", "Every number in it equals the stored number"],
      ["Open the source of any number", "The link lands on the right page or cell"],
      ["Ask when a figure is missing", "A missing figure becomes a question, not a guess"],
      ["Show when two files disagree", "Both figures and both sources appear, and the executive picks"]],
    test: "Upload two files that disagree, settle it, and correct one number. The tree uses the chosen figures." },
  { name: "Questions that fit the company", builds: "Wording and free-text answers.",
    steps: [
      ["Adapt the wording to the company", "The adapted question keeps the same answers and the same branches"],
      ["Turn a typed answer into a choice", "The result is always one of the listed answers or “not sure”"],
      ["Fall back when the model is unavailable", "The standard wording appears and the session continues"]],
    test: "Score 50 typed answers against hand-marked ones. At least 45 match, and the rest ask again instead of guessing.", kind: "Scored set" }],
  accept: "Five companies the team has never seen, public or private. A finance person from each corrects no more than one figure in ten, and can open the source of every figure." },

{ name: "Build the plan and challenge it",
  adds: "The timeline, the options for each move, and the challenge round.",
  can: "turn their moves into a timeline, choose how to do each one, and see what happens when things go wrong.",
  settles: "Does the plan help someone decide, or only look convincing?",
  phases: [
  { name: "Placing the moves", builds: "The scheduling rules.",
    steps: [
      ["Give each move to the first free team", "No team ever has two moves at once"],
      ["Do shared groundwork once", "Two moves that need customer records pay for the clean-up once"],
      ["Leave out what doesn’t fit, with the reason", "On random plans, spending never passes the limit, and every move left out has a reason"],
      ["Work out money out and money back", "The three-move example spends $398,000, reaches –$383,208 in week 16 and is back above zero in week 51"]],
    test: "Save a plan, open it on another computer and get the same timeline and totals." },
  { name: "Options and trade-offs", builds: "Buy, set up or build for each move.",
    steps: [
      ["Calculate setup, running cost, weeks and saving for each option", "Each option matches the hand-worked example"],
      ["Describe the trade-off", "Every option shows at least one gain and one cost"],
      ["Switch options", "Switching away and back restores the original plan"]],
    test: "Switch one move from “set up” to “build”. The timeline, spending, payback and moves that fit all update together." },
  { name: "The timeline", builds: "The view of teams, tests and money.",
    steps: [
      ["Set spending, teams and appetite for risk", "Each control changes only its own setting"],
      ["Draw moves, groundwork and tests", "Bar positions match the weeks from the calculation"],
      ["Draw money out and back", "The lowest point on screen equals the calculated one"],
      ["Reorder moves", "The new order is saved, and it can be done by keyboard"]],
    test: "For ten saved plans, the numbers read from the screen equal the numbers from the calculation." },
  { name: "The challenge round", builds: "Challenges chosen from the plan itself.",
    steps: [
      ["Choose challenges that apply", "A plan with nothing to build never gets “the builder leaves”"],
      ["Calculate the damage", "Half use of a tool halves its savings but not its running cost"],
      ["Calculate each answer", "The same moves stay in the plan, so only the answer’s effect shows"],
      ["Record accepted risks", "Each one is saved with what it would cost"]],
    test: "Play the round on five saved plans. The same plan always gets the same challenges, and every answer reaches the final plan." }],
  accept: "Three executives each build a plan and face the challenges. Each can say what they would do first, what could go wrong and what they changed or accepted because of the challenge." },

{ name: "Leave with something to act on",
  adds: "First 30 days, the board page, questions to colleagues, and results.",
  can: "hand someone the first 30 days, give the board one page, and come back with results.",
  settles: "Does anything happen after the session ends?",
  phases: [
  { name: "The steps for each move", builds: "Owner, first 30 days, test, pass and miss.",
    steps: [
      ["Fill the steps from the process library", "Every move has a first 30 days, a pass mark and a fallback"],
      ["Assign an owner", "The owner appears on the steps and on the board page"],
      ["Name moves unlocked by shared groundwork", "Only moves that need the same groundwork are named"]],
    test: "Change a move from “set up” to “buy” in the plan. Its steps and dates update." },
  { name: "The board page", builds: "One page from the same data, saved as PDF.", tool: ["pdf"],
    steps: [
      ["Write the ask, the moves, the risks and what was left alone", "Every number on the page equals the session’s number"],
      ["List what is still an estimate", "Every unconfirmed input behind the plan is named"],
      ["Save as PDF", "A plan with five moves fits on one page"]],
    test: "Create the PDF, read its text back and compare every number with the saved session." },
  { name: "Questions to colleagues", builds: "One question, one link, no account.",
    steps: [
      ["Send a link for one question", "The link shows that question and nothing else from the session"],
      ["Expire the link", "A used or old link shows a clear message and saves nothing"],
      ["Bring the reply into the tree", "The number changes, and the record names who answered"]],
    test: "Send a question, answer it from another browser, and see the cost and the plan update in the open session." },
  { name: "Results and return visits", builds: "What happened, and the plan that follows.",
    steps: [
      ["Record a pass or a miss", "A miss counts 35% of the saving until it is retested"],
      ["Keep the original plan", "Results never overwrite the plan that was approved"],
      ["Compare the plan with the results", "The difference equals the change in each move, added up"]],
    test: "Come back to a saved plan, record one pass and one miss, and get a revised plan and board page." }],
  accept: "One executive finishes a session and sends the board page to someone who has never seen the app. That reader can say what is being asked for, what happens first, how it will be tested and the biggest risk." },

{ name: "Ready for customers",
  adds: "Deletion, backups, an outside security test, and a second industry.",
  can: "trust the app with confidential numbers, and use it in a different industry.",
  settles: "Is it safe, and does it work beyond a distributor?",
  phases: [
  { name: "Records and deletion", builds: "The change log, export and full deletion.",
    steps: [
      ["Log every changed figure", "Each entry has who, when, old value and new value"],
      ["Export a company’s data", "The export opens and matches the session"],
      ["Delete a company", "No table, file or background job still holds its data"]],
    test: "Create a company, run a session, delete the company, then search the database and the file store. Nothing remains." },
  { name: "Watching and recovery", builds: "Alerts, backups and a plan for outages.",
    steps: [
      ["Alert on errors, slow pages and failed reading", "A forced error raises one alert with no customer figures in it"],
      ["Keep working when the language model is down", "Pricing, planning and saved sessions still work"],
      ["Restore from backup", "A restored database passes its checks"]],
    test: "Restore the latest backup into an empty copy of the app and open a saved session." },
  { name: "Outside security test", builds: "Someone who didn’t build the app tries to break in.",
    steps: [
      ["List what an attacker would want and how they could get it", "Every item has a test, or a recorded reason for accepting it"],
      ["Scan code and libraries on every change", "A planted password blocks the change"],
      ["Bring in an outside tester", "Every serious finding gets a test that fails before the fix and passes after it"]],
    test: "Repeat every serious finding from the outside test against the fixed app. None still works." },
  { name: "Speed and access", builds: "A session that never feels slow and works for everyone.",
    steps: [
      ["Update numbers fast", "A correction on a 200-box tree shows within a tenth of a second"],
      ["Finish a session by keyboard", "Every control can be reached, used and left"],
      ["Name everything for screen readers", "Each box is read with its name, value and status"]],
    test: "Complete a full session by keyboard alone, and again at phone size." },
  { name: "A second industry", builds: "A new question set and process library, as data.",
    steps: [
      ["Write the questions and processes", "They pass the same format checks as the first set"],
      ["Check that everything can be reached", "A scripted session reaches every process and dead end"],
      ["Have someone from the industry review it", "Every process has their approval or a recorded change"]],
    test: "Run every earlier milestone’s scripted session on the new industry. No product code changes." }],
  accept: "Two companies in different industries complete a full session on the live app with their own files. Every earlier acceptance test is run again and still passes." }
];

// box: [name, layer, first milestone, later milestones that improve it]
const MAP = [
  ["What the executive uses", [["Questions", 1, [2, 4]], ["Price a process", 1, [3]], ["The board", 2, [7]], ["AI test", 3, []], ["Moves in hand", 3, []], ["Read-back", 4, []], ["Game plan", 5, []], ["Challenge", 5, []], ["Steps", 6, []], ["Board page", 6, []], ["Colleague link", 6, []]]],
  ["What works out the answers", [["Calculation", 1, [3, 5]], ["Business tree", 2, []], ["Suggestions", 2, []], ["Scheduling", 5, []], ["Results", 6, []]]],
  ["What the app knows", [["Question set", 2, [4, 7]], ["Process library", 3, [7]], ["AI cost factors", 3, []], ["Standard accounts", 4, []]]],
  ["What it reads", [["Reading set", 1, [4]], ["Accounts", 4, []], ["Plans and text", 4, []]]],
  ["What it stands on", [["Checks and deploys", 1, []], ["Saved sessions", 1, [6]], ["Private files", 4, []], ["Sign-in and separation", 4, []], ["Change log", 7, []], ["Deletion", 7, []], ["Backups", 7, []]]]
];

// id, title, phase, [[option, good for, watch for]], start with
const TOOLS = [
["app", "App framework", "1.1", [
  ["Next.js with TypeScript", "Screens and server in one place. The calculation can run in both, so numbers update without waiting.", "Long file reading needs a separate background worker."],
  ["React with Vite, plus Hono for the server", "A smaller, clearer split between screen and server.", "More to connect by hand."],
  ["React plus Python (FastAPI)", "Python has the widest choice of document tools.", "The calculation would exist in two languages, or every edit would wait for the server."]],
  "Next.js with TypeScript. One calculation package for the browser and the server removes a whole class of mismatched numbers."],
["db", "Database", "1.1", [
  ["Postgres on Neon", "Copies the database for each preview, which suits testing.", "Sign-in and file storage come from elsewhere."],
  ["Postgres on Supabase", "Database, files and sign-in together.", "More of the app depends on one supplier."],
  ["Postgres on AWS, Azure or Google Cloud", "Fits customers who insist on a certain cloud.", "More to set up and look after."]],
  "Postgres in any of the three. Use plain SQL migrations and a thin query library (Drizzle or Kysely), so moving later stays easy."],
["calc", "Calculation", "1.2", [
  ["Plain TypeScript functions", "Easy to read, test and compare with the prototype.", "Rules change through code."],
  ["[HyperFormula](https://handsontable.com/docs/hyperformula/guide/licensing.html)", "Runs spreadsheet formulas, so finance people could edit rules.", "Version 4 is proprietary and needs a license key."],
  ["decimal.js, alongside either", "Exact decimals.", "Slower and wordier. Often unnecessary if money is rounded only when shown."]],
  "Plain functions. The prototype already has them, with results to check against."],
["read", "Document reading", "1.4", [
  ["[Claude reading PDFs directly](https://platform.claude.com/docs/en/build-with-claude/citations)", "Understands messy layouts, and returns the page and the quoted text.", "Can’t cite scans with no text layer. Excel and PowerPoint must be converted first."],
  ["[Docling](https://github.com/DS4SD/docling)", "Open source (MIT). Runs on your own servers and reads PDF, Excel and PowerPoint.", "Returns structure, not meaning. A model still has to match lines to accounts."],
  ["[Azure Document Intelligence](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/layout?view=doc-intel-4.0.0)", "Gives the position of every table cell, and reads scans.", "No table analysis for Excel. Another supplier sees the files."],
  ["A spreadsheet library, for Excel only", "Exact values and cell addresses, with no model involved.", "Finding the right table still takes rules or a model."]],
  "Run the trial before choosing. The likely result is a mix: a spreadsheet library for Excel, Claude for PDFs with text, and Docling or Azure for scans."],
["model", "Language model", "1.4", [
  ["Claude Opus 5.6", "The hardest reading and judgment.", "Slowest and dearest of the three."],
  ["Claude Sonnet 5.6", "Everyday wording and typed answers.", "Check it on the reading set before using it for accounts."],
  ["Claude Haiku 5.5", "Fast sorting and simple matching.", "Weaker on unclear documents."],
  ["Another supplier behind the same interface", "A fallback, and a fair comparison.", "Each one needs its own scoring run."]],
  "Start with the strongest, then move each task down to a cheaper model when its score holds. [Citations can’t be combined with a fixed JSON format](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), so ask for one cited line per figure and check the format in code."],
["tree", "Drawing the tree", "2.2", [
  ["[React Flow](https://reactflow.dev/learn/layouting/layouting)", "Pan, zoom, selection and custom boxes are ready made. Open source (MIT).", "It doesn’t place the boxes. That needs a layout method."],
  ["HTML and SVG by hand, as in the prototype", "Full control, and it already behaves as wanted.", "Touch, zoom and keyboard handling are yours to maintain."],
  ["Canvas (Konva or PixiJS)", "Thousands of moving shapes.", "Text, forms and screen readers become hard. This tree has few boxes and many forms."]],
  "React Flow, with the prototype’s own layout method. Box sizes vary, which rules out d3-hierarchy. Dagre and d3-flextree are the ready-made alternatives."],
["jobs", "Background work", "4.2", [
  ["[pg-boss](https://github.com/timgit/pg-boss)", "A job queue inside Postgres. Nothing new to run. Open source (MIT).", "Needs an always-on worker, and you build your own monitoring."],
  ["[Inngest](https://upstash.com/blog/durable-workflow-engines-compared-every-major-option-in-2026)", "Resumes from the last finished step, and works inside a serverless app.", "Another supplier in the path."],
  ["Trigger.dev", "Long tasks in TypeScript, with no time limit.", "Deploys separately from the app."],
  ["Temporal", "Very long, complex processes.", "Heavy for reading a few files."]],
  "pg-boss if the app runs on a normal server, Inngest if it is serverless."],
["pdf", "Board page as PDF", "6.2", [
  ["Print the web page with Chromium", "The PDF matches the screen, from one design.", "Needs a browser on the server."],
  ["react-pdf", "No browser needed.", "The page is designed twice."]],
  "Chromium. The tests already use it."],
["auth", "Sign-in", "4.1", [
  ["WorkOS", "Built around company sign-on, which finance teams often require.", "More than a small pilot needs."],
  ["Clerk", "Quick to add, with ready-made screens and company accounts.", "Check company sign-on terms before relying on it."],
  ["Better Auth", "Open source (MIT). User records stay in your database.", "You carry the security upkeep."]],
  "WorkOS if early customers require company sign-on. Otherwise Clerk."],
["evals", "Scoring the language model", "1.4", [
  ["Our own scorer, run with the unit tests", "Accounts have right answers, so simple code can mark them.", "No history or screens."],
  ["[Promptfoo](https://openai.com/index/openai-to-acquire-promptfoo/)", "Compares prompts and models from one file. Open source (MIT).", "OpenAI announced in 2026 that it would acquire it. Check it still suits other suppliers’ models."],
  ["[Langfuse](https://langfuse.com/blog/joining-clickhouse)", "Records every model call. Can run on your own servers.", "Some company features need a paid license. Now owned by ClickHouse."],
  ["Braintrust", "Strong comparison screens.", "Hosted first. Running it yourself needs an enterprise agreement."]],
  "Our own scorer from the first milestone. Add Langfuse when real companies start using the app."]
];
const TESTKIT = [
  ["Vitest", "Unit tests"], ["fast-check", "Rules checked on hundreds of random inputs"], ["Stryker", "Breaks the calculation on purpose, to check that the tests notice"],
  ["Testcontainers", "A real Postgres for each phase test"], ["Playwright", "Real browsers, phone sizes and picture comparison"], ["axe", "Accessibility scans inside the browser tests"],
  ["[SEC company facts](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)", "Free reported figures for public companies, for checking what the reader found"]
];
module.exports = { M, MAP, TOOLS, TESTKIT };
