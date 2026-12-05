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
        <p>Project-paid live answers selected. Your question and the selected source excerpts are sent to Anthropic. No personal API key is needed.</p>
        <button type="button" className={`${btnSecondary} mt-2`} onClick={() => setDemoCode('')}>Use free sample instead</button>
      </> : <>
        <p>The labeled sample answer makes no model API calls.</p>
        {available && <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); setDemoCode(draft); setDraft('') }}>
          <label htmlFor={id}>Class demo code
            <input id={id} type="password" autoComplete="off" maxLength={256} value={draft} onChange={e => setDraft(e.target.value)} className="ml-2 rounded border border-slate-300 p-2" />
          </label>
          <button className={btnSecondary} disabled={!draft.trim()}>Use live answers</button>
        </form>}
        {!available && <p className="mt-1 text-xs">Project-paid live answers are not enabled. You can still explore the records and sample citation.</p>}
      </>}
    </div>
  )
}
