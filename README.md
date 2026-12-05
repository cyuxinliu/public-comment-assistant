# public-comment-assistant
An AI research and drafting tool that helps local advocates track environmental proposals, find commenting deadlines, and prepare public comments with verifiable citations. Starting in Beaumont, Texas.


Deployment: see [docs/deployment.md](docs/deployment.md). The Vercel class demo
defaults to sample answers without model API usage; optional live answers use a
project-owned server key.

Class demo code for live llm testing: PeBDgVRfq08-WLIuLAZ4

## The problem

When a company asks a state agency such as the Texas Commission on Environmental
Quality (TCEQ) for a new air permit, an amendment or a renewal, the public can often
comment before the agency decides. To write a useful comment, an advocate has to:

- find the notice and work out whether the comment period is still open
- read long technical documents to see what the company is actually asking for
- check the facility's past emissions and compliance record
- learn what neighbors, the company and the agency are saying

These pieces are spread across agency databases, notices, news and community
discussions. This tool brings them together for each permit. Every answer points
back to the exact passage in an official document, so advocates can check it before
quoting it.

## What the prototype does

1. **Permit list.** A short list of real Beaumont-area air permits, each showing the
   facility, location, what is proposed and the comment status.
2. **Permit page.** For each permit:
   - a plain-language summary of the proposal
   - the comment status (`open`, `closed` or `unverified`) and deadline, taken only
     from an official agency record. If the deadline can't be verified, the page says
     **Deadline unverified**.
   - links to the official notice and the other source documents
   - a **What people are saying** section, crediting each position to the person or
     group who said it, with a link to the source
3. **Ask a question.** The user chooses which documents to search (**This permit**,
   **Facility history** or **Both**) and asks a question in plain language.
4. **Answer and evidence.** The answer comes with the exact excerpts it relies on.
   Each excerpt shows the document title, page or section, publisher and a link to
   the original. **Copy excerpt and citation** copies the quote and its full
   citation together.

Answers follow rules set in [AGENTS.md](AGENTS.md):

- They use only the loaded documents. When the records don't answer a question, the
  answer says so and explains what is missing.
- **Proposed emissions limits** and **reported emissions** are always labeled
  separately, so a permitted limit is never presented as what a facility actually
  emitted.
- Vague questions get a clarifying question instead of a guess.
- Prewritten demo answers are labeled **Sample answer**.

### The permits loaded

| Permit | Facility | Case |
|---|---|---|
| PAL50 | ExxonMobil Beaumont Refinery: renewal of plant-wide NOx and VOC limits | **Full case:** official notice, technical review, facility history, a community viewpoint and the agency's final action |
| 124670 | G-3 Chickadee Purchaser chemical plant: air permit renewal | Summary only (official notice) |
| 182843 | Hoimyung Texas: new dispersant production facility | Summary only (official notice) |
| O1636 | Arkema Beaumont Plant: federal operating permit renewal | Summary only (official notice) |

Every excerpt was checked word for word against the original PDF. The verification
notes are in [data/README.md](data/README.md).

## How an answer is produced

The answer pipeline is in [frontend/src/answer/](frontend/src/answer/). It's shared by
the browser and the server.

1. **Pick the documents** ([retrieve.ts](frontend/src/answer/retrieve.ts)). Keep only
   the sources in the scope the user selected. The curated records are short (PAL50
   has 13 passages), so every passage in scope is sent to the model. When full
   documents are loaded, this step becomes a ranked search.
2. **Build the prompt** ([prompt.ts](frontend/src/answer/prompt.ts)). The instructions
   tell the model to answer only from the passages, keep limits and reported
   emissions apart, never turn a "within 30 days of publication" window into a
   calendar deadline, and credit viewpoints to whoever said them. Each passage is
   tagged with its source ID, passage ID, page or section, and emissions label.
3. **Ask Claude** ([claude.ts](frontend/src/answer/claude.ts)). One request to
   Anthropic's Messages API. The model must return JSON in a fixed shape
   ([schema.ts](frontend/src/answer/schema.ts)): a status, a short answer and the
   **IDs** of the passages it relied on. It does not return quoted text.
4. **Check the answer against the record** ([ground.ts](frontend/src/answer/ground.ts)).
   Citations that don't match a passage in the selected documents are dropped. The
   excerpt, page reference and emissions label for each citation are copied from the
   verified record, so quotes can't be altered or invented. If no citation survives,
   no answer is shown.

Each answer has one of four statuses: `answered`, `insufficient_evidence` (only partly
supported), `no_evidence` or `needs_clarification`. If the selected scope has no
documents loaded, the app replies without calling the model.

### Sample answers and live answers

- **Sample answer (default).** The PAL50 page includes one prewritten answer to *"Would
  this renewal let the refinery emit more nitrogen oxides?"*, labeled **Sample
  answer**. It makes no model calls and costs nothing.
- **Live answers (optional, class demo).** A presenter enters a private **class demo
  code**. The browser sends the question to a server function
  ([api/answer.ts](api/answer.ts), [server/answer.ts](server/answer.ts)), which runs
  the pipeline with a project-owned Anthropic API key stored on Vercel. The key never
  reaches the browser. Live answers are turned off unless they're configured, only
  work for PAL50, and stop at a set expiry time.
  [docs/deployment.md](docs/deployment.md) covers setup, costs and spending
  safeguards.

## Repository layout

| Path | What's there |
|---|---|
| [AGENTS.md](AGENTS.md) | Product scope, the shared permit record format and the rules answers must follow |
| [data/permits/](data/permits/) | One JSON file per permit: facility, proposal, comment status, sources with verbatim passages, and viewpoints |
| [data/README.md](data/README.md) | How each record and excerpt was verified |
| [frontend/](frontend/) | React + TypeScript + Vite + Tailwind app ([frontend/README.md](frontend/README.md)) |
| [frontend/src/pages/](frontend/src/pages/) | Permit list and permit detail pages |
| [frontend/src/components/](frontend/src/components/) | Comment status, documents, viewpoints, question box, answer and citation cards |
| [frontend/src/answer/](frontend/src/answer/) | The answer pipeline described above |
| [frontend/src/api/](frontend/src/api/) | The only code that loads permits and requests answers. Switches between local data, the server function and mock data. |
| [frontend/eval/](frontend/eval/) | Test questions run against the real model |
| [api/answer.ts](api/answer.ts), [server/answer.ts](server/answer.ts) | Vercel server function for live answers |
| [docs/api-contract.md](docs/api-contract.md) | Request and response formats shared by the data, the frontend and the answer service |
| [docs/deployment.md](docs/deployment.md) | Deploying the class demo on Vercel |

## Running it

You need Node.js 24 (24.15 or later). From the repository root:

```sh
npm ci                              # install dependencies
npm run dev --workspace frontend    # start the app at http://localhost:5173
npm test                            # unit and UI tests (fake model, no API calls)
npm run lint
npm run build                       # production build and server type check
```

The local dev server shows the permits and the sample answer. It doesn't run the
Vercel server function, so live answers need `vercel dev` or a deployment. See
[docs/deployment.md](docs/deployment.md).

To check answer quality against the real model, run the test questions with your own
Anthropic API key. This makes about 14 short billable requests:

```sh
ANTHROPIC_API_KEY=sk-ant-... npm run eval --workspace frontend
```

The questions are in [frontend/eval/questions.ts](frontend/eval/questions.ts). Each
checks the answer's status, required citations and wording that must or must not
appear. The current set was written to test the rules above. Real questions from
advocates should be added with `origin: 'advocate'`.

## Limitations

- **One complete case.** Only PAL50 has a full set of documents. The other three
  permits have only their official notice, and live answers are limited to PAL50.
- **Selected excerpts, not full documents.** Answers search short verified passages,
  not the whole PDFs.
- **Comment status is checked by hand,** as of the date in
  [data/README.md](data/README.md). It isn't tracked live.
- **Source links depend on TCEQ's website.** If TCEQ's site is down, the "Open
  original source" links won't load.

## What's next

Based on feedback from local advocates (Terry Stelly of Southeast Texas Clean Air &
Water, and others):

- search by facility name or permit number
- alerts for new notices, public meetings and changes to comment deadlines
- a writing area for drafting a public comment from the gathered evidence
- more permits, other Texas counties and other permit types
