import { useEffect, useId, useState } from 'react'
import { setDemoCode, useDemoCode } from '../../answer/demoAccess'
import { btnSecondary } from '../ui/buttonStyles'

export function DemoAccessPanel() {
  const [available, setAvailable] = useState(false)
  const [draft, setDraft] = useState('')
  const code = useDemoCode()
  const id = useId()
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/answer', { signal: controller.signal }).then(r => r.ok ? r.json() : null)
      .then(data => setAvailable(data?.liveEnabled === true)).catch(() => {})
    return () => controller.abort()
  }, [])
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">
      {code ? <>
        <p>Live answers selected. Your question and the selected source excerpts are sent to Anthropic to prepare an answer.</p>
        <button type="button" className={`${btnSecondary} mt-2`} onClick={() => setDemoCode('')}>Use sample answer instead</button>
      </> : <>
        <p>Try a sample question to explore how evidence and citations work.</p>
        {available && <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); setDemoCode(draft); setDraft('') }}>
          <label htmlFor={id}>Class demo code
            <input id={id} type="password" autoComplete="off" maxLength={256} value={draft} onChange={e => setDraft(e.target.value)} className="ml-2 rounded border border-slate-300 p-2" />
          </label>
          <button className={btnSecondary} disabled={!draft.trim()}>Use live answers</button>
        </form>}
        {!available && <p className="mt-1 text-xs">Live answers are currently unavailable. You can still review the sources and try the sample answer.</p>}
      </>}
    </div>
  )
}
