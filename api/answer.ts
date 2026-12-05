import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleAnswer } from '../server/answer.js'

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Allow', 'GET, POST')
  const header = req.headers['x-demo-code']
  const code = typeof header === 'string' ? header : ''
  const body = req.body
  if (JSON.stringify(body ?? '').length > 5000 || code.length > 256) {
    res.statusCode = 413
    res.end(JSON.stringify({ error: { message: 'Request too large.' } }))
    return
  }
  const result = await handleAnswer(req.method ?? '', body, code, process.env, async (key, model) => {
    const { createClaudeCaller } = await import('../frontend/src/answer/claude.js')
    return createClaudeCaller(key, { server: true, model })
  })
  res.statusCode = result.status
  res.end(JSON.stringify(result.body))
}
