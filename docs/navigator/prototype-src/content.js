// Sample company, tree, questions and processes. All figures are invented for the sample company.
// Money is in dollars. Volumes are per month at $420M revenue and scale with revenue.
const SAMPLE = { name: "Halden Supply", what: "industrial parts", revenue: 420e6, goods: 302e6, overhead: 80e6, stock: 85e6, owed: 33e6, days: 50, plant: 80e6, people: 1100 };
const TAX = 0.25;

const GOALS = {
  margin: { label: "Keep more of each sale", first: "over", line: "Overhead is where repeated work hides, so start there." },
  growth: { label: "Sell more", first: "cust", line: "Start with what customers pay you for." },
  cash: { label: "Free up cash", first: "cash", line: "Start with the cash you can’t use." },
  speed: { label: "Move faster", first: "over", line: "Start with the people customers wait on." }
};

// Branches. val(b) returns dollars. pick maps an answer to the child it points at.
const BRANCH = {
  over: { label: "Overhead", lens: "ROIC tree", val: b => b.overhead, unit: "a year", q: "Which part of overhead has grown fastest?", pick: [["Serving customers", "serve"], ["Finance", "fin"], ["Sales", "sales"], ["IT", "it"]], kids: ["serve", "fin", "sales", "it", "other"] },
  cash: { label: "Cash tied up", lens: "ROIC tree", val: b => b.stock + recv(b) - b.owed, unit: "", q: "What holds more cash than it should?", pick: [["Customers who haven’t paid", "recv"], ["Stock on the shelves", "stock"]], kids: ["recv", "stock", "owed"] },
  cust: { label: "What customers pay for", lens: "Value map", val: b => b.revenue, unit: "a year", q: "When you lose a customer, what usually happened?", pick: [["Someone quoted faster", "price"], ["They bought the wrong part", "choose"]], kids: ["price", "choose"] },
  deliv: { label: "Buying and delivery", lens: "ROIC tree", val: b => b.goods, unit: "a year", q: "Which of these costs surprised you last quarter?", pick: [["Freight", "freight"], ["Supplier prices", "product"], ["Warehouse labour", "whl"]], kids: ["product", "freight", "whl"] },

  serve: { label: "Serving customers", lens: "Process map", val: b => b.overhead * 0.0875, unit: "a year", q: "What fills most of a service rep’s day?", pick: [["“Where is my order?”", "status"], ["Typing in orders", "orders"], ["Returns", "returns"]], kids: ["status", "orders", "returns"] },
  fin: { label: "Finance", lens: "Process map", val: b => b.overhead * 0.1125, unit: "a year", q: "What does the finance team complain about?", pick: [["Supplier invoices", "invoices"], ["Closing the month", "close"], ["Reports nobody reads", "pack"]], kids: ["invoices", "close", "pack"] },
  sales: { label: "Sales", lens: "Process map", val: b => b.overhead * 0.2, unit: "a year", q: "What eats into selling time?", pick: [["Writing up visits", "notes"], ["Travel", "travel"]], kids: ["notes", "travel"] },
  it: { label: "IT", lens: "Process map", val: b => b.overhead * 0.15, unit: "a year", q: "Where does the IT money go?", pick: [["Everyday requests", "tickets"], ["Licences and hosting", "licences"]], kids: ["tickets", "licences"] },
  recv: { label: "Unpaid invoices", lens: "Process map", val: b => recv(b), unit: "", q: b => `Customers take ${b.days} days to pay. Why?`, pick: [["They pay late", "chase"], ["Our invoices are wrong", "disputes"], ["We offer long terms", "terms"]], kids: ["chase", "disputes", "terms"] },
  stock: { label: "Stock", lens: "Process map", val: b => b.stock, unit: "", q: "Why is there so much stock?", pick: [["We guess what to buy", "forecast"], ["We buy in bulk for the discount", "bulk"]], kids: ["forecast", "bulk"] },
  price: { label: "A price today", lens: "Process map", say: "9,000 quotes a month", q: "What slows a quote down?", pick: [["Finding the parts", "quotes"], ["Getting a discount approved", "discounts"]], kids: ["quotes", "discounts"] },
  choose: { label: "The right part", lens: "Process map", say: "5,200 questions a month", q: "Where do customers get stuck?", pick: [["Describing what broke", "advice"], ["Reading our product pages", "pages"]], kids: ["advice", "pages"] },
  freight: { label: "Freight", lens: "Process map", val: b => b.goods * 0.1258, unit: "a year", q: "Where does freight money leak?", pick: [["We get overcharged", "bills"], ["We pick dear carriers", "carrier"]], kids: ["bills", "carrier"] },
  product: { label: "Product", lens: "Process map", val: b => b.goods * 0.7881, unit: "a year", q: "Why do supplier prices creep up?", pick: [["Rises slip through", "rises"], ["We don’t negotiate hard", "deals"]], kids: ["rises", "deals"] }
};
const recv = b => b.revenue * b.days / 365;

// Dead ends: places where the answer is not a process.
const STOP = {
  other: { label: "Rent, HR, legal", val: b => b.overhead * 0.45, unit: "a year", why: "Mostly rent, insurance and one-off work. No single process here is big enough to change." },
  owed: { label: "Owed to suppliers", val: b => b.owed, unit: "", why: "This one helps you: suppliers are lending you the money. Leave it." },
  whl: { label: "Warehouse labour", val: b => b.goods * 0.0861, unit: "a year", why: "Lifting and packing needs machines, not language AI. Look at it as an equipment decision." },
  terms: { label: "Setting credit terms", why: "Long terms are a choice you made to win business. Changing them is a decision, not a process." },
  bulk: { label: "Bulk buying", why: "Whether the discount is worth the cash is a sum you can do once. It doesn’t need AI." },
  travel: { label: "Travel", why: "Face time sells. There is no process to improve here." },
  licences: { label: "Licences and hosting", why: "Renegotiate these at renewal. That happens once a year, not every day." },
  deals: { label: "Negotiating with suppliers", why: "A handful of big conversations a year. Keep your best people on them." }
};

// steps: [name, minutes, can AI help]. fit: share of those minutes each kind of AI removes.
// ans: suggested answers to the five test questions, up to the exit. why: the reason for each suggestion.
const PROC = {
  status: { label: "Order-status replies", unit: "questions", vol: 22000, rate: 38, role: "service team", steps: [["Read it", .5], ["Find the order", 2.5, 1], ["Check the carrier", 2, 1], ["Write back", 1, 1], ["Sort out problems", .5]],
    wait: ["Customers wait 3 hours for an answer", "Most get one in minutes"], fit: { rules: .18, skill: .18, rag: .36, workflow: .5, agent: .5 }, size: 1, needs: "orders", ans: [1, 0, 0, 1], why: ["Customers do need to know where their order is.", "People ask in their own words, so a form or a rule misses most of them.", "It’s the same look-ups each time.", "Find the order, check the carrier, write back."], catches: 1,
    goal: { margin: 2, growth: 1, cash: 0, speed: 3 }, ask: ["Dana, service lead", 1.12], first: ["List the 10 most common questions", "Give the AI read-only access to orders", "Run it beside 5 reps, who send every reply"], test: "Reps send 8 of 10 drafts unchanged", miss: "Keep it for the 3 easiest questions and retest" },
  orders: { label: "Typing in emailed orders", unit: "orders", vol: 26000, rate: 38, role: "service team", steps: [["Open the email", .5], ["Read the order", 1.5, 1], ["Match the parts", 1.5, 1], ["Key it in", 1, 1], ["Check it", .5]], leak: ["Wrong parts shipped", 280e3, .3],
    wait: ["Orders wait 2 hours to be entered", "Most go in within 5 minutes"], fit: { rules: .14, skill: .22, rag: .29, workflow: .5, agent: .47 }, size: 1.1, needs: "orders", ans: [1, 0, 0, 1], why: ["Until customers all order online, someone has to enter these.", "Every customer lays out an order differently.", "Reading differs, but the steps don’t.", "Read, match, key in."], catches: 1,
    goal: { margin: 2, growth: 1, cash: 0, speed: 3 }, ask: ["Dana, service lead", .9], first: ["Collect 500 past orders with the right answer", "Match parts against the live catalogue", "Have the AI fill the order and a rep press send"], test: "95 of 100 orders right first time", miss: "Limit it to the 20 customers who order most" },
  returns: { label: "Returns and credits", unit: "returns", vol: 2400, rate: 38, role: "service team", steps: [["Read the request", 3, 1], ["Check the order and policy", 7, 1], ["Decide", 4], ["Issue the credit", 5, 1], ["Tell the customer", 3, 1]],
    wait: ["Customers wait 6 days for a credit", "Simple ones clear the same day"], fit: { rules: .22, skill: .22, rag: .32, workflow: .4, agent: .4 }, size: 1, needs: "orders", ans: [1, 0, 0, 1], why: ["You sell physical parts, so some come back.", "The policy has too many exceptions for fixed rules.", "The order of work is the same.", "Read, check, credit, reply."], catches: 0,
    goal: { margin: 1, growth: 1, cash: 0, speed: 2 }, ask: ["Dana, service lead", 1.05], first: ["Write the returns policy down in plain words", "Sort last year’s returns by reason", "Have the AI recommend, and a rep decide"], test: "Reps agree with 9 of 10 recommendations", miss: "Use it to gather the facts only" },
  invoices: { label: "Paying supplier invoices", unit: "invoices", vol: 14000, rate: 46, role: "accounts payable team", steps: [["Open and read", 1, 1], ["Key it in", 1.5, 1], ["Match to the order", 1.5, 1], ["Chase mismatches", 1.5], ["Approve", .5]], leak: ["Missed early-payment discounts", 300e3, .36],
    wait: ["An invoice takes 11 days to approve", "Clean ones clear in a day"], fit: { rules: .25, skill: .22, rag: .22, workflow: .5, agent: .43 }, size: 1, needs: null, ans: [1, 0, 0, 1], why: ["Suppliers have to be paid.", "Every supplier’s invoice looks different.", "Read, key, match, approve. Always in that order.", "Four steps across two systems."], catches: 1,
    goal: { margin: 3, growth: 0, cash: 1, speed: 1 }, ask: ["Marcus, controller", 1.08], first: ["Pick the 50 suppliers who bill most", "Run three months of old invoices through it", "Send every mismatch to a person"], test: "90 of 100 invoices read with no fixes", miss: "Ask big suppliers to send data instead of PDFs" },
  close: { label: "Closing the month", unit: "accounts", vol: 340, fixed: 1, rate: 46, role: "accounting team", steps: [["Pull balances", 10, 1], ["Match entries", 20, 1], ["Explain differences", 15, 1], ["Review", 10]],
    wait: ["The month closes on day 9", "It closes on day 6"], fit: { rules: .18, skill: .36, rag: .29, workflow: .36, agent: .29 }, size: 1, needs: null, ans: [1, 0, 0, 0, 0], why: ["You have to close the books.", "Matching is rules, but explaining a difference isn’t.", "The checklist is the same every month.", "It’s one expert job, repeated for each account.", "The ledger export has everything it needs."], catches: 1,
    goal: { margin: 1, growth: 0, cash: 0, speed: 3 }, ask: ["Marcus, controller", 1], first: ["Write down how your best accountant does it", "Turn that into a skill for 5 accounts", "Compare it with last month’s close"], test: "The reviewer changes fewer than 1 in 10 explanations", miss: "Use it for matching and leave explanations to people" },
  pack: { label: "Weekly report pack", unit: "reports", vol: 60, fixed: 1, rate: 46, role: "finance analysts", steps: [["Collect the data", 90, 1], ["Build the charts", 100, 1], ["Write the notes", 50, 1]],
    wait: ["60 reports a month, 6 of them opened", "The 6 that get read"], fit: { rules: .43, skill: .36, rag: .22, workflow: .43, agent: .36 }, size: .8, needs: null, ans: [0], why: ["Only 6 of the 60 were opened last month. Making them faster would still be waste."], catches: 1,
    goal: { margin: 1, growth: 0, cash: 0, speed: 1 }, ask: ["Marcus, controller", 1], first: ["Stop sending 54 of them", "Wait to see who asks", "Keep the ones people ask for"], test: "Nobody asks again for 55 of the 60", miss: "Bring back only the reports people asked for" },
  notes: { label: "Writing up sales visits", unit: "visits", vol: 3000, rate: 58, role: "sales team", steps: [["Recall the visit", 3], ["Type it up", 6, 1], ["Set the follow-up", 3, 1]],
    wait: ["Notes go in 4 days late", "They go in from the car park"], fit: { rules: .07, skill: .5, rag: .29, workflow: .43, agent: .36 }, size: .9, needs: null, ans: [1, 0, 0, 0, 0], why: ["You need a record of what was promised.", "Every conversation is different.", "It’s always notes in, summary out.", "It’s one step: write it up.", "What the rep says is all it needs."], catches: 1,
    goal: { margin: 1, growth: 3, cash: 0, speed: 1 }, ask: ["Ines, head of sales", .85], first: ["Agree what a good visit note looks like", "Have 6 reps dictate notes for two weeks", "Compare follow-ups with the other reps"], test: "6 of 6 reps want to keep it", miss: "Shorten the note and try again" },
  tickets: { label: "Everyday IT requests", unit: "requests", vol: 700, rate: 52, role: "IT desk", steps: [["Read it", 2, 1], ["Find the cause", 6, 1], ["Fix it", 5, 1], ["Close it", 2, 1]],
    wait: ["People wait 5 hours for a fix", "Simple fixes take minutes"], fit: { rules: .22, skill: .14, rag: .25, workflow: .29, agent: .4 }, size: 1, needs: null, ans: [1, 0, 1], why: ["Laptops break.", "Rules cover passwords and not much else.", "Each fault leads somewhere different."], catches: 0,
    goal: { margin: 0, growth: 0, cash: 0, speed: 1 }, ask: ["Sam, IT manager", 1], first: ["Sort last quarter’s requests by cause", "Let the agent read systems but change nothing", "Have IT approve every fix"], test: "7 of 10 suggested fixes are right", miss: "Keep it for looking up answers" },
  chase: { label: "Chasing late payers", unit: "late accounts", vol: 3400, rate: 44, role: "credit team", steps: [["Pick who to chase", 3, 1], ["Check their history", 4, 1], ["Write the reminder", 4, 1], ["Call hard cases", 3], ["Log it", 1, 1]], cashDays: 4,
    wait: ["A late account waits 12 days for a first reminder", "It gets one the next morning"], fit: { rules: .22, skill: .25, rag: .29, workflow: .43, agent: .43 }, size: .8, needs: "customers", ans: [1, 0, 0, 1], why: ["Late payers don’t chase themselves.", "Who to chase, and how firmly, takes judgment.", "The routine is the same for every account.", "Pick, check, write, log."], catches: 1,
    goal: { margin: 1, growth: 0, cash: 3, speed: 1 }, ask: ["Priya, head of credit", 1.15], first: ["Pick 200 late accounts for the test", "Write three reminders: gentle, firm, final", "Have the AI draft and the credit team send"], test: "Those 200 accounts pay 4 days sooner", miss: "AI keeps drafting, people keep sending, retest in 60 days" },
  disputes: { label: "Settling invoice disputes", unit: "disputes", vol: 1500, rate: 44, role: "credit team", steps: [["Read the complaint", 5, 1], ["Find the proof", 20, 1], ["Decide", 10], ["Fix the invoice", 8, 1], ["Reply", 5, 1]], cashDays: 2, leak: ["Credits given just to end the argument", 420e3, .24],
    wait: ["A dispute takes 23 days to settle", "Clear cases settle in 3"], fit: { rules: .07, skill: .14, rag: .29, workflow: .29, agent: .43 }, size: .8, needs: "customers", ans: [1, 0, 1], why: ["Some invoices will always be questioned.", "No two complaints are alike.", "Sometimes the proof is in the order, sometimes in a delivery photo, sometimes in an email."], catches: 0,
    goal: { margin: 1, growth: 0, cash: 3, speed: 1 }, ask: ["Priya, head of credit", .95], first: ["Gather 100 settled disputes and their proof", "Let the agent search and write up the case", "Have a person decide every one"], test: "The case file is complete 8 times in 10", miss: "Limit it to pricing disputes" },
  forecast: { label: "Planning what to stock", unit: "products", vol: 4000, rate: 50, role: "buying team", steps: [["Pull past sales", 1, 1], ["Guess next month", 1.5, 1], ["Set the order", 1], ["Adjust", .5]], leak: ["Paying to store parts nobody orders", 900e3, .21], cashStock: .05,
    wait: ["Slow sellers sit for 140 days", "They sit for about 125"], fit: { rules: .43, skill: .07, rag: .07, workflow: .22, agent: .22 }, size: 1.8, needs: null, ans: [1, 1], why: ["You have to decide what to buy.", "Forecasting is maths on past sales. Ordinary software has done it well for years, and a language model does it worse."], catches: 1,
    goal: { margin: 2, growth: 0, cash: 3, speed: 0 }, ask: ["Tomas, head of buying", 1], first: ["Check three years of sales history for gaps", "Forecast the top 500 products", "Compare with what buyers would have ordered"], test: "It beats the buyers on 6 of 10 products", miss: "Fix the sales history first" },
  quotes: { label: "Preparing quotes", unit: "quotes", vol: 9000, rate: 58, role: "inside sales team", steps: [["Read the request", 2, 1], ["Find the parts", 4, 1], ["Set the price", 4], ["Write the quote", 3, 1], ["Follow up", 1, 1]], leak: ["Profit lost on slow quotes", 1200e3, .12],
    wait: ["Customers wait a day for a price", "They get one within the hour"], fit: { rules: .11, skill: .25, rag: .32, workflow: .43, agent: .4 }, size: 1.3, needs: "orders", ans: [1, 0, 0, 1], why: ["No quote, no sale.", "Requests arrive as emails, photos and part numbers.", "The steps are the same for each quote.", "Read, find, write, follow up."], catches: 1,
    goal: { margin: 2, growth: 3, cash: 0, speed: 3 }, ask: ["Ines, head of sales", 1.1], first: ["Measure today’s win rate and time to quote", "Give 6 reps drafts and leave 6 without", "Keep pricing with people"], test: "The 6 reps with drafts quote twice as fast", miss: "Use it to find parts and leave the writing" },
  discounts: { label: "Approving discounts", unit: "requests", vol: 1800, rate: 70, role: "sales managers", steps: [["Read the request", 2, 1], ["Check the margin", 4, 1], ["Approve", 4, 1]], leak: ["Discounts deeper than needed", 500e3, .18],
    wait: ["Reps wait 9 hours for a yes", "Normal ones are instant"], fit: { rules: .58, skill: .22, rag: .22, workflow: .36, agent: .29 }, size: 1, needs: null, ans: [1, 1], why: ["Someone has to guard the margin.", "If the margin stays above your floor, say yes. That’s a rule, not a judgment."], catches: 1,
    goal: { margin: 2, growth: 2, cash: 0, speed: 2 }, ask: ["Ines, head of sales", 1], first: ["Agree a margin floor for each product group", "Approve anything above it automatically", "Send the rest to a manager"], test: "8 of 10 requests need no manager", miss: "Raise the floor and review it monthly" },
  advice: { label: "Helping customers pick a part", unit: "questions", vol: 5200, rate: 38, role: "service team", steps: [["Understand the need", 2], ["Search the catalogues", 4, 1], ["Answer", 3, 1]], leak: ["Wrong parts sent back", 260e3, .18],
    wait: ["Customers wait 5 hours for advice", "They get it while still on the phone"], fit: { rules: .07, skill: .14, rag: .47, workflow: .36, agent: .36 }, size: 1, needs: null, ans: [1, 0, 0, 0, 1], why: ["Advice is why they call you and not a website.", "Customers describe parts, they don’t name them.", "It’s one question and one answer.", "It’s a look-up, then a reply.", "The answer is in your catalogues and spec sheets."], catches: 1,
    goal: { margin: 1, growth: 3, cash: 0, speed: 2 }, ask: ["Dana, service lead", 1.06], first: ["Load the 12 catalogues people use most", "Have 4 reps ask it before they search", "Record every wrong answer"], test: "9 of 10 answers name the right part", miss: "Add missing catalogues before trying again" },
  pages: { label: "Fixing product pages", unit: "pages", vol: 2500, rate: 38, role: "catalogue team", steps: [["Spot the gaps", 3, 1], ["Look up the facts", 4, 1], ["Rewrite", 5, 1]], leak: ["Orders lost on unclear pages", 200e3, .15],
    wait: ["A bad page stays up for 4 months", "It’s fixed in a week"], fit: { rules: .07, skill: .47, rag: .4, workflow: .4, agent: .29 }, size: 1, needs: null, ans: [1, 0, 0, 0, 0], why: ["Customers buy from these pages.", "Writing can’t be done by rule.", "Every page gets the same treatment.", "It’s one job: turn a spec into a clear page.", "The supplier’s spec sheet has the facts."], catches: 1,
    goal: { margin: 0, growth: 2, cash: 0, speed: 0 }, ask: ["Lee, catalogue manager", 1], first: ["Agree what a good page looks like", "Rewrite 100 of the worst pages", "Compare orders before and after"], test: "Orders from those pages rise 5%", miss: "Fix photos first, then words" },
  bills: { label: "Checking freight bills", unit: "bills", vol: 8200, rate: 46, role: "accounts payable team", steps: [["Read the bill", 1, 1], ["Compare with the contract", 1, 1], ["Dispute it", 1, 1]], leak: ["Overcharges nobody catches", 420e3, .36],
    wait: ["1 bill in 10 gets checked", "Every bill gets checked"], fit: { rules: .29, skill: .29, rag: .36, workflow: .43, agent: .36 }, size: .9, needs: null, ans: [1, 0, 0, 1], why: ["Carriers make mistakes, usually in their favour.", "Contracts are written in prose, with exceptions.", "Same check on every bill.", "Read, compare, dispute."], catches: 1,
    goal: { margin: 3, growth: 0, cash: 0, speed: 0 }, ask: ["Marcus, controller", 1.04], first: ["Collect the contracts for your 5 biggest carriers", "Recheck last quarter’s bills", "Send the overcharges to the carriers"], test: "It finds at least $25K in one old quarter", miss: "Check only the 5 biggest carriers" },
  carrier: { label: "Picking a carrier", unit: "shipments", vol: 11000, rate: 38, role: "shipping desk", steps: [["Look up rates", 1, 1], ["Compare", 1, 1], ["Book", .5, 1]], leak: ["Paying more than the cheapest option", 380e3, .3],
    wait: ["Booking takes 3 minutes a shipment", "It happens on its own"], fit: { rules: .58, skill: .07, rag: .14, workflow: .36, agent: .29 }, size: 1.1, needs: null, ans: [1, 1], why: ["Parts have to ship.", "Cheapest carrier that arrives on time. That’s a formula, and AI would only add cost."], catches: 1,
    goal: { margin: 3, growth: 0, cash: 0, speed: 1 }, ask: ["Jo, shipping manager", 1], first: ["Load every carrier’s rate card", "Compare its choice with yours for two weeks", "Switch on booking for one warehouse"], test: "Average cost per shipment falls 4%", miss: "Fix the rate cards and rerun" },
  rises: { label: "Checking supplier price rises", unit: "price lines", vol: 6000, rate: 50, role: "buying team", steps: [["Read the notice", 1, 1], ["Find the agreed price", 2, 1], ["Accept or push back", 1]], leak: ["Rises you accept by mistake", 700e3, .24],
    wait: ["Notices sit for 2 weeks", "Each one is checked on arrival"], fit: { rules: .14, skill: .22, rag: .47, workflow: .4, agent: .36 }, size: 1, needs: null, ans: [1, 0, 0, 0, 1], why: ["Suppliers raise prices all year.", "The agreed price sits in contracts and old emails.", "Same question every time: did we agree to this?", "It’s one look-up.", "The answer is in your own contracts."], catches: 1,
    goal: { margin: 3, growth: 0, cash: 0, speed: 0 }, ask: ["Tomas, head of buying", 1.1], first: ["Gather contracts for the top 30 suppliers", "Check last year’s price rises against them", "Flag anything you didn’t agree to"], test: "It finds 10 rises you could have refused", miss: "Cover the top 10 suppliers only" }
};

const TEST = [
  { q: "Should this work exist at all?", exit: 0, to: "drop" },
  { q: "Can a fixed rule or formula do it?", exit: 1, to: "rules" },
  { q: "Do the steps change every time?", exit: 1, to: "agent" },
  { q: "Is it several steps in a row?", exit: 1, to: "workflow" },
  { q: "Does it need your own records?", exit: 1, to: "rag", other: "skill" }
];

const KIND = {
  drop: { name: "Stop doing it", noun: "stop", say: "The cheapest process is the one you don’t run.", setup: 5e3, weeks: 1, unit: 0, upkeep: 0, risk: 1 },
  rules: { name: "Ordinary automation", noun: "automation", say: "Plain software with fixed rules. No AI needed, and easier to trust.", setup: 60e3, weeks: 6, unit: .005, upkeep: 12e3, risk: 1 },
  skill: { name: "A skill", noun: "skill", say: "Your best person’s method, written down so the AI follows it the same way each time.", setup: 30e3, weeks: 3, unit: .03, upkeep: 10e3, risk: 1 },
  rag: { name: "RAG", noun: "look-up assistant", say: "AI that looks things up in your own records before it answers, and shows where it looked.", setup: 100e3, weeks: 8, unit: .05, upkeep: 28e3, risk: 2 },
  workflow: { name: "An AI workflow", noun: "workflow", say: "A fixed series of steps, with AI doing the reading and writing inside them.", setup: 150e3, weeks: 10, unit: .06, upkeep: 36e3, risk: 2 },
  agent: { name: "An agent in a harness", noun: "agent", say: "AI that chooses its own steps, inside limits you set: what it can open, what it can change, and when it must stop and ask.", setup: 240e3, weeks: 16, unit: .25, upkeep: 60e3, risk: 3 }
};

const OPTION = {
  buy: { name: "Buy a tool", setup: .6, run: 1.9, weeks: .6, gain: .92, risk: 0, good: "Quickest to start.", bad: "You pay for every item, and leaving is hard." },
  config: { name: "Set up what we own", setup: 1, run: 1, weeks: 1, gain: 1, risk: 0, good: "Uses systems you already pay for.", bad: r => `Someone in the ${r} has to own it.` },
  build: { name: "Build our own", setup: 2.2, run: .8, weeks: 1.8, gain: 1.05, risk: 1, good: "It’s yours, and you can reuse it.", bad: "Slowest, and you look after it forever." }
};

const BASE = {
  orders: { label: "Connect the order system", cost: 35e3, weeks: 4 },
  customers: { label: "Clean up customer records", cost: 20e3, weeks: 3 }
};
const RISK = { careful: { label: "Careful", max: 2, test: 8 }, balanced: { label: "Balanced", max: 3, test: 4 }, bold: { label: "Bold", max: 4, test: 2 } };

// What success looks like for each process: [the test, pass mark, unit], [what must not get worse, today, unit]
const MEASURE = {
  status: { test: ["Drafts reps send unchanged", 8, "of 10"], guard: ["Wrong answers sent", 3, "in 100"] },
  orders: { test: ["Orders right first time", 95, "of 100"], guard: ["Wrong parts shipped", 40, "a month"] },
  returns: { test: ["Recommendations reps agree with", 9, "of 10"], guard: ["Credits reversed later", 12, "a month"] },
  invoices: { test: ["Invoices read with no fixes", 90, "of 100"], guard: ["Invoices paid twice or wrongly", 5, "a month"] },
  close: { test: ["Explanations the reviewer leaves alone", 9, "of 10"], guard: ["Corrections after the close", 4, "a month"] },
  pack: { test: ["Reports nobody asks for again", 55, "of 60"], guard: ["Decisions held up by a missing report", 0, "a month"] },
  notes: { test: ["Reps who want to keep it", 6, "of 6"], guard: ["Promised follow-ups missed", 9, "a month"] },
  tickets: { test: ["Suggested fixes that are right", 7, "of 10"], guard: ["Fixes that had to be undone", 2, "a month"] },
  chase: { test: ["How much sooner the 200 accounts pay", 4, "days"], guard: ["Complaints about reminders", 6, "a month"] },
  disputes: { test: ["Case files that are complete", 8, "of 10"], guard: ["Settled disputes reopened", 7, "a month"] },
  forecast: { test: ["Products where it beats the buyers", 6, "of 10"], guard: ["Orders short because stock ran out", 30, "a month"] },
  quotes: { test: ["How much faster the test reps quote", 2, "times"], guard: ["Quotes with a wrong price", 8, "a month"] },
  discounts: { test: ["Requests that need no manager", 8, "of 10"], guard: ["Deals below the margin floor", 3, "a month"] },
  advice: { test: ["Answers that name the right part", 9, "of 10"], guard: ["Wrong parts sent back", 45, "a month"] },
  pages: { test: ["Rise in orders from those pages", 5, "%"], guard: ["Customer reports of wrong facts", 4, "a month"] },
  bills: { test: ["Overcharges found in one old quarter", 25, "$K"], guard: ["Disputes the carrier wins", 3, "a month"] },
  carrier: { test: ["Drop in average cost per shipment", 4, "%"], guard: ["Late deliveries", 60, "a month"] },
  rises: { test: ["Rises you could have refused", 10, "found"], guard: ["Fair price rises refused by mistake", 1, "a month"] }
};
const STOPPED = { test: ["People who don’t ask for it back", 9, "of 10"], guard: ["Problems caused by stopping", 0, "a month"], first: ["Tell everyone who receives it", "Stop for 30 days", "Write down who asks for it, and why"] };
const USE = 80;   // share of the work that should go the new way by the end of the test

// The AI ROI score. Benefits are cut and costs raised until there is evidence.
const SCORE = { years: 3, discount: .1, checked: .8, guess: .7, cost: 1.1, top: 999 };
const BAND = [[0, "Loses money"], [100, "Thin"], [150, "Good"], [250, "Strong"]];
