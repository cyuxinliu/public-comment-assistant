import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_QUESTION, localPermits } from '../api/local'
import { PermitDetailPage } from '../pages/PermitDetailPage'
import { getDemoCode, setDemoCode } from './demoAccess'

const CODE = 'class-demo-code-123'
const renderPal50 = () => render(<MemoryRouter initialEntries={['/permits/exxonmobil-beaumont-pal50-renewal']}><Routes>
  <Route path="/permits/:permitId" element={<PermitDetailPage />} />
</Routes></MemoryRouter>)

describe('project-paid class demo', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    vi.stubGlobal('fetch', vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => options?.method === 'POST'
      ? new Response(JSON.stringify({ status: 'answered', question: DEMO_QUESTION, scope: 'both', answer: 'The NOx cap is unchanged.', citations: [{ sourceId: 'src-technical', passageId: 't1', excerpt: localPermits[0].sources[1].passages[0].text, locator: 'p. 1' }], isSample: false }))
      : new Response(JSON.stringify({ liveEnabled: true }))))
  })
  afterEach(() => { act(() => setDemoCode('')); vi.unstubAllGlobals() })

  it('uses samples by default without asking for a personal API key', async () => {
    renderPal50()
    expect(await screen.findByRole('button', { name: 'View sample answer' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Anthropic API key')).not.toBeInTheDocument()
    expect(getDemoCode()).toBe('')
  })

  it('sends only the request and class code to the same-origin server, then switches back', async () => {
    const user = userEvent.setup()
    renderPal50()
    await user.type(await screen.findByLabelText('Class demo code'), CODE)
    await user.click(screen.getByRole('button', { name: 'Use live answers' }))
    await user.type(screen.getByLabelText('Your question'), DEMO_QUESTION)
    await user.click(screen.getByRole('button', { name: 'Ask' }))
    expect(await screen.findByText('The NOx cap is unchanged.')).toBeInTheDocument()
    expect(screen.queryByText('Sample answer')).not.toBeInTheDocument()
    const calls = vi.mocked(fetch).mock.calls
    const posted = calls.find(([, init]) => init?.method === 'POST')!
    expect(posted[0]).toBe('/api/answer')
    expect(posted[1]?.headers).toMatchObject({ 'X-Demo-Code': CODE })
    expect(JSON.parse(posted[1]?.body as string)).toEqual({ permitId: localPermits[0].id, question: DEMO_QUESTION, scope: 'both' })
    expect(sessionStorage.getItem('pca.demoCode')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Use sample answer instead' }))
    expect(screen.getByRole('button', { name: 'View sample answer' })).toBeInTheDocument()
  })

  it('shows server errors instead of silently substituting a sample', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => new Response(JSON.stringify(options?.method === 'POST' ? { error: { message: 'Demo expired.' } } : { liveEnabled: true }), { status: options?.method === 'POST' ? 503 : 200 })))
    act(() => setDemoCode(CODE))
    const user = userEvent.setup()
    renderPal50()
    await user.type(await screen.findByLabelText('Your question'), DEMO_QUESTION)
    await user.click(screen.getByRole('button', { name: 'Ask' }))
    expect(await screen.findByText('Demo expired.')).toBeInTheDocument()
  })
})
