# Class demo deployment on Vercel

## Default: no model API usage

Import this GitHub repository into Vercel with **Root Directory `.`** (the repository
root, not `frontend`). Select Node.js **24.x**, at least 24.15 locally. `vercel.json`
sets installation, build, output, server-function duration, and SPA rewrites.
No database is needed: permit records remain in `data/permits/`.

Leave all server variables unset for the first deployment. The four permit cases,
original source links, labeled PAL50 sample answer, and citation copying work without
model API calls. GET `/api/answer` should return `{"liveEnabled":false}`.
Refreshing `/permits/exxonmobil-beaumont-pal50-renewal` should load the case.
There is no visitor API-key input in the deployed UI.

Local static preview and verification, from the repository root:

```sh
npm ci
npm test
npm run lint
npm run build
npm run preview --workspace frontend
```

Vite's local server/preview does not run Vercel Functions. The sample workflow still
works; use `vercel dev` from the root to exercise the function locally. Do not set
`VITE_API_BASE_URL` for this deployment; it uses local data plus `/api/answer`.
Leave `VITE_USE_MOCKS` unset or `false`.

## Optional: project-paid live answers

Live model usage is not guaranteed to be free. Check your project's Anthropic credits
and billing first. No credits or payment settings have been accessed or changed by
this implementation. Do not enable this mode until you accept the provider's costs.

Configure these **server-only** variables in Vercel and redeploy:

| Variable | Value |
| --- | --- |
| `ENABLE_LIVE_ANSWERS` | `true` only when ready to make billable calls |
| `ANTHROPIC_API_KEY` | A project-owned key, entered in Vercel, never committed |
| `ANTHROPIC_MODEL` | A model available to that account; default `claude-opus-5-5` |
| `DEMO_ACCESS_CODE` | A private class code, 12–256 characters, shared only with presenters/testers |
| `DEMO_EXPIRES_AT` | An ISO timestamp after the presentation, including timezone, e.g. `2026-12-05T04:00:00Z` (replace if past) |

None of these variables should have a `VITE_` prefix. The project key must never be
included in browser code. Class codes stay in browser memory, not persistent storage.
The code field is shown only when the server reports live mode is configured.
Visitors can switch back to the sample explicitly. Errors never silently substitute
a sample for a live answer. Only PAL50 is enabled for live questions in this demo.
Questions and selected source passages are sent to Anthropic for live answers.

Requests are restricted to the server's curated record, 1,000-character questions,
a 2,048 output-token limit, a 30-second pipeline deadline, a 25-second SDK timeout,
and no automatic SDK retries or fallback-model calls. The live endpoint requires
the private code and refuses new requests after the demo expiry. Tests use fake
model calls and do not spend API credits.

**These controls are not a global spending cap or distributed rate limit.** No
process-local counter is represented as one: Vercel can run multiple instances.
Before enabling live mode, set provider workspace spending/rate controls appropriate
to the class budget, disable automatic credit reload if zero additional spend is
required, and consider Vercel deployment protection or firewall rules. Possession
of the class code permits repeated calls until expiry or disablement. If you need
a strict application-wide request quota, add durable quota storage before enabling
public access. For a strictly zero-API-cost presentation, leave live mode disabled.

After the presentation, disable `ENABLE_LIVE_ANSWERS`, redeploy, and revoke the demo
key if it is no longer needed. Expiry is an additional safeguard; in-flight requests
may still finish after the cutoff.

## Release checks

- Confirm production branch and reviewed commit include teammates' Component 3 work.
- Run tests, lint, build, and server type checking (`npm run build` includes it).
- Open the list and a direct permit URL, then refresh the detail page.
- Run the sample, open the original source, and copy its citation.
- If live mode is enabled, verify wrong codes fail and one authorized live answer
  has grounded citations. This final live/provider check requires project credits
  and has not been performed by the automated tests.
- Keep the real-data limitations visible: three summary-only cases, selected
  excerpts rather than full-document search, and manually verified comment status.

References: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite),
[environment variables](https://vercel.com/docs/environment-variables),
[Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing).
