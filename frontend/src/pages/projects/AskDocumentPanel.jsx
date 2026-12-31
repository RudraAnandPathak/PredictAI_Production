import { useEffect, useRef, useState } from 'react';
import { phase7 } from '../../api/index.js';
import { describeError } from '../../features/identity/validation.js';
import { EXAMPLES, MAX_QUESTION, askBody, pageLabel, sourceLine } from '../../features/workspace/askDocument.js';

function Reply({ r, onOpenPage }) {
  const line = sourceLine(r);
  return (
    <div className="msg msg--assistant">
      <p className="msg__text">{r.answer}</p>
      {line ? <p className="muted">{line}</p> : null}
      {r.citations.length ? (
        <details>
          <summary>Where this comes from ({r.citations.length})</summary>
          <ul className="list">{r.citations.map((c) => (
            <li key={c.n}>
              [{c.n}] “{c.quote}”{' '}
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => onOpenPage(c.page_start)}>Open {pageLabel(c, r.page_estimated)}</button>
            </li>
          ))}</ul>
        </details>
      ) : null}
    </div>
  );
}

/** Chat about one document. The chat lives in this page only: leaving the tab clears it. */
export function AskDocumentPanel({ asset, onOpenPage }) {
  const [turns, setTurns] = useState([]);
  const [text, setText] = useState('');
  const [useAi, setUseAi] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }); }, [turns.length]);

  async function send(question) {
    if (busy) return;
    const body = askBody(question, turns, useAi);
    setBusy(true); setError('');
    setTurns((t) => [...t, { role: 'user', text: body.question }]);
    try {
      const reply = await phase7.askDocument(asset.id, body);
      setTurns((t) => [...t, { role: 'assistant', reply }]);
    } catch (e) { setError(describeError(e)); } finally { setBusy(false); }
  }
  function submit(e) { e.preventDefault(); if (!text.trim() || busy) return; setText(''); send(text); }

  return (
    <div className="stack">
      <p className="muted">Ask about this document. Answers point to the page they came from. This chat is not saved.</p>
      <div className="chat" role="log" aria-live="polite" aria-label="Questions about this document">
        {turns.length === 0 ? <div className="chat__empty"><p>Try one of these:</p><div className="chip-row">{EXAMPLES.map((q) => <button key={q} type="button" className="btn btn--ghost btn--sm" onClick={() => send(q)}>{q}</button>)}</div></div> : null}
        {turns.map((t, i) => (t.role === 'user' ? <div key={i} className="msg msg--user"><p>{t.text}</p></div> : <Reply key={i} r={t.reply} onOpenPage={onOpenPage} />))}
        {busy ? <p className="muted" role="status">Reading the document…</p> : null}
        <div ref={end} />
      </div>
      {error ? <p className="message message--error" role="alert">{error}</p> : null}
      <form className="askbar" onSubmit={submit}>
        <label className="sr-only" htmlFor="ask-document">Your question</label>
        <input id="ask-document" value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_QUESTION} placeholder="Ask about this document" disabled={busy} />
        <button type="submit" className="btn" disabled={busy || !text.trim()}>Ask</button>
      </form>
      <label className="check"><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> Use AI. Your question and the matching parts of this document may be sent to Google Gemini, which may use free-tier text to improve its products. Untick to get direct quotes only.</label>
    </div>
  );
}
