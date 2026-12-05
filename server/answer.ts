import { timingSafeEqual } from 'node:crypto'
import pal50 from '../data/permits/exxonmobil-beaumont-pal50-renewal.json' with { type: 'json' }
import { answerQuestion, type CallModel } from '../frontend/src/answer/pipeline.js'
import type { AskRequest, Permit } from '../frontend/src/types/index.js'

export type DemoEnv = Record<string, string | undefined>
export function liveEnabled(env: DemoEnv, now = Date.now()) {
  return env.ENABLE_LIVE_ANSWERS === 'true' && !!env.ANTHROPIC_API_KEY &&
    (env.DEMO_ACCESS_CODE?.length ?? 0) >= 12 &&
    (env.DEMO_ACCESS_CODE?.length ?? 0) <= 256 &&
    Number.isFinite(Date.parse(env.DEMO_EXPIRES_AT ?? '')) &&
    Date.parse(env.DEMO_EXPIRES_AT!) > now
}

export async function handleAnswer(
  method: string, body: unknown, code: string, env: DemoEnv,
  makeCaller: (key: string, model: string) => Promise<CallModel>,
) {
  const enabled = liveEnabled(env)
  if (method === 'GET') return { status: 200, body: { liveEnabled: enabled } }
  if (method !== 'POST') return { status: 405, body: { error: { message: 'Method not allowed.' } } }
  if (!enabled) return { status: 503, body: { error: { message: 'Live answers are disabled or the demo has expired. Use the sample answer.' } } }
  const expected = Buffer.from(env.DEMO_ACCESS_CODE!)
  const supplied = Buffer.from(code)
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return { status: 401, body: { error: { message: 'The class demo code was not accepted.' } } }
  }
  const req = body as Partial<AskRequest> | null
  if (!req || typeof req !== 'object' || typeof req.question !== 'string' ||
      !req.question.trim() || req.question.length > 1000 ||
      !['permit', 'facility_history', 'both'].includes(req.scope ?? '')) {
    return { status: 400, body: { error: { message: 'Enter a question of 1–1,000 characters and a valid document scope.' } } }
  }
  if (req.permitId !== pal50.id) return { status: 404, body: { error: { message: 'Live answers are available only for the complete PAL50 case.' } } }
  try {
    // Only server-owned records are used. Client-supplied sources/prompts are ignored.
    const caller = await makeCaller(env.ANTHROPIC_API_KEY!, env.ANTHROPIC_MODEL || 'claude-opus-5-5')
    const answer = await answerQuestion(pal50 as Permit, req as AskRequest, caller, AbortSignal.timeout(30000))
    return { status: 200, body: answer }
  } catch {
    // Do not return SDK errors, credentials, or provider request details.
    return { status: 502, body: { error: { message: 'Live answers are unavailable. Try again later or switch to the sample answer.' } } }
  }
}
