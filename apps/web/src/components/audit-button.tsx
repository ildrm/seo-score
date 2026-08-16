'use client';

import { Play, X } from 'lucide-react';
import { useState } from 'react';

export function AuditButton() {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  return (
    <>
      <button className="primaryButton" type="button" onClick={() => setOpen(true)}>
        <Play aria-hidden="true" size={14} fill="currentColor" />
        Run audit
      </button>
      {open ? (
        <div className="dialogBackdrop" role="presentation" onMouseDown={() => setOpen(false)}>
          <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="audit-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialogHeader">
              <div>
                <h2 id="audit-title">Configure audit</h2>
                <p>Set responsible limits for the next crawl of acme.com.</p>
              </div>
              <button className="iconButton" type="button" aria-label="Close dialog" onClick={() => setOpen(false)}><X size={18} /></button>
            </div>
            {submitted ? (
              <div className="successState" role="status">
                <span className="successMark">✓</span>
                <h3>Audit request ready</h3>
                <p>Connect this demo screen to the authenticated crawl endpoint to enqueue the configured audit.</p>
                <button className="secondaryButton" type="button" onClick={() => { setSubmitted(false); setOpen(false); }}>Done</button>
              </div>
            ) : (
              <form className="auditForm" onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}>
                <label>Maximum pages<input name="maxPages" type="number" min="1" max="10000" defaultValue="500" /></label>
                <label>Crawl depth<input name="maxDepth" type="number" min="0" max="30" defaultValue="8" /></label>
                <label>Concurrency<input name="concurrency" type="number" min="1" max="16" defaultValue="4" /></label>
                <label className="checkField"><input name="robots" type="checkbox" defaultChecked /> Respect robots.txt</label>
                <p className="formNote">JavaScript rendering is not enabled in this crawl profile.</p>
                <div className="dialogActions">
                  <button className="secondaryButton" type="button" onClick={() => setOpen(false)}>Cancel</button>
                  <button className="primaryButton" type="submit"><Play size={14} fill="currentColor" /> Queue audit</button>
                </div>
              </form>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
