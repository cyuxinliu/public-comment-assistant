// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { handleAnswer, liveEnabled } from '../../../server/answer'

const env = { ENABLE_LIVE_ANSWERS: 'true', ANTHROPIC_API_KEY: 'server-secret', DEMO_ACCESS_CODE: 'private-class-code', DEMO_EXPIRES_AT: '2099-01-01T00:00:00Z' }
const request = { permitId: 'exxonmobil-beaumont-pal50-renewal', question: 'Would NOx increase?', scope: 'permit' }
const model = vi.fn(async () => ({ status: 'answered', answer: 'The cap is unchanged.', citations: [{ sourceId: 'src-technical', passageId: 't1' }], missingInfo: null, clarifyingQuestion: null, suggestedQuestions: [] }))
const make = vi.fn(async () => model)

describe('server demo boundary', () => {
  it('defaults off and requires a key, long code, and future expiry', () => {
    expect(liveEnabled({})).toBe(false)
    expect(liveEnabled({ ...env, DEMO_ACCESS_CODE: 'short' })).toBe(false)
    expect(liveEnabled({ ...env, DEMO_EXPIRES_AT: '2000-01-01' })).toBe(false)
    expect(liveEnabled({ ...env, DEMO_EXPIRES_AT: 'invalid' })).toBe(false)
    expect(liveEnabled({ ...env, ANTHROPIC_API_KEY: '' })).toBe(false)
    expect(liveEnabled(env)).toBe(true)
  })
  it('reports availability without revealing server configuration', async () => {
    expect(await handleAnswer('GET', null, '', env, make)).toEqual({ status: 200, body: { liveEnabled: true } })
  })
  it.each([
    ['POST', request, '', env, 401],
    ['POST', request, env.DEMO_ACCESS_CODE, {}, 503],
    ['POST', { ...request, scope: 'all' }, env.DEMO_ACCESS_CODE, env, 400],
    ['POST', { ...request, question: 'a'.repeat(1001) }, env.DEMO_ACCESS_CODE, env, 400],
    ['POST', { ...request, permitId: 'other' }, env.DEMO_ACCESS_CODE, env, 404],
    ['DELETE', request, env.DEMO_ACCESS_CODE, env, 405],
  ])('rejects invalid access/request without a model call', async (method, body, code, config, status) => {
    make.mockClear()
    const result = await handleAnswer(method as string, body, code as string, config as typeof env, make)
    expect(result.status).toBe(status)
    expect(make).not.toHaveBeenCalled()
  })
  it('grounds model IDs against server records and ignores client-provided sources', async () => {
    const result = await handleAnswer('POST', { ...request, sources: [{ text: 'invented' }] }, env.DEMO_ACCESS_CODE, env, make)
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ isSample: false, citations: [{ excerpt: 'No increase to existing emission caps or allowable emissions are proposed in this permit renewal.' }] })
    expect(model.mock.calls[0]).toBeDefined()
  })
  it('does not expose provider errors or keys', async () => {
    const result = await handleAnswer('POST', request, env.DEMO_ACCESS_CODE, env, async () => async () => { throw new Error('server-secret') })
    expect(result.status).toBe(502)
    expect(JSON.stringify(result)).not.toContain('server-secret')
  })
})
