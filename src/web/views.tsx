import {useState} from 'react';
import type {FormEvent} from 'react';
import {escalationAlerts, handoffBottlenecks, lexicalSearch, metrics} from './lib/domain.ts';
import type {Policy, Scored, Seed} from './lib/domain.ts';
import {MODEL, REVISION, semanticSearch} from './lib/ai.ts';
import {EVIDENCE_GATE, OFFBOARDING, SYSTEM, darkSource} from './lib/diagrams.ts';
import type {Diagram} from './lib/diagrams.ts';
import {returnedTaskKeys} from './lib/workspace.ts';
import type {Workspace} from './lib/workspace.ts';
import {SearchInputSchema} from './lib/schemas.ts';

function Heading({title, description}: Readonly<{title: string; description: string}>) {
  return <div className="page-title"><h1>{title}</h1><p>{description}</p></div>;
}

export function Workforce({seed, workspace}: Readonly<{seed: Seed; workspace: Workspace}>) {
  const summary = metrics(seed.employees, workspace.workflows);
  const returned = returnedTaskKeys(workspace.notes);
  const bottlenecks = handoffBottlenecks(workspace.workflows, returned);
  const caseDates = new Map(workspace.cases.map(entry => [entry.id, entry.date]));
  const alerts = escalationAlerts(workspace.workflows, {
    caseDates,
    referenceDate: new Date().toISOString().slice(0, 10),
    returnedKeys: returned,
  });
  const cards = [
    ['Headcount', summary.total], ['Active', summary.active],
    ['Joining / leaving', summary.joining + ' / ' + summary.leaving],
    ['Verified workflows', summary.complete + ' / ' + workspace.workflows.length],
  ] as const;
  return <>
    <Heading title="Workforce overview" description="Headcount and case coverage across the synthetic workforce." />
    <div className="grid">{cards.map(([label, value]) => <div key={label} className="card">
      <div className="muted">{label}</div><div className="metric">{value}</div>
    </div>)}</div>
    <div className="card">
      <h2>Headcount by team</h2>
      {Object.entries(summary.teams).map(([team, count]) => <div key={team} className="bar-row">
        <span>{team}</span><div className="bar" aria-hidden="true"><span ref={element => {
          if (element) element.style.width = (summary.total ? count / summary.total * 100 : 0) + '%';
        }} /></div><b>{count}</b>
      </div>)}
    </div>
    <div className="card"><h2>Handoff bottlenecks by team</h2><div className="table-wrap">
      <table>
        <thead><tr><th>Team</th><th>Open tasks</th><th>Awaiting review</th><th>Returned</th><th>Blocked</th></tr></thead>
        <tbody>{bottlenecks.map(row => <tr key={row.owner}>
          <td><strong>{row.owner}</strong></td><td>{row.open}</td><td>{row.awaitingReview}</td>
          <td>{row.returned}</td><td>{row.blocked}</td>
        </tr>)}</tbody>
      </table>
    </div></div>
    <div className="card">
      <h2>Escalations and reminders</h2>
      {alerts.length === 0 ? <p className="muted">No overdue tasks or returned escalations.</p> : <div className="table-wrap">
        <table>
          <thead><tr><th>Case</th><th>Task</th><th>Owner</th><th>Due</th><th>Escalate to</th><th>Level</th><th>Reason</th></tr></thead>
          <tbody>{alerts.map(alert => <tr key={`${alert.workflowId}/${alert.taskId}`}>
            <td><code>{alert.workflowId}</code></td>
            <td><strong>{alert.taskLabel}</strong></td>
            <td>{alert.owner}</td>
            <td>{alert.dueDate ?? 'Not set'}</td>
            <td>{alert.escalateTo}</td>
            <td><span className={'pill ' + (alert.severity === 'escalate' ? 'blocked' : 'reported')}>
              {alert.severity === 'escalate' ? 'Escalate' : 'Remind'}
            </span></td>
            <td>{alert.reason}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </div>
    <div className="card"><h2>Employee roster</h2><div className="table-wrap">
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Team</th><th>Status</th><th>Employment</th></tr></thead>
        <tbody>{seed.employees.map(employee => <tr key={employee.id}>
          <td><code>{employee.id}</code></td><td><strong>{employee.name}</strong></td><td>{employee.team}</td>
          <td><span className={'pill ' + (employee.status === 'Active' ? 'complete' : employee.status === 'Joining' ? 'review' : 'blocked')}>{employee.status}</span></td>
          <td>{employee.type}</td>
        </tr>)}</tbody>
      </table>
    </div></div>
  </>;
}

function DiagramFigure({diagram}: Readonly<{diagram: Diagram}>) {
  const [selected, setSelected] = useState<number>();
  const detail = selected === undefined ? undefined : diagram.regions[selected]?.[5];
  return <figure className="diagram">
    <div className="diagram-stage">
      <img className="theme-light-only" src={diagram.src} width={diagram.width} height={diagram.height} alt={diagram.alt} />
      <img className="theme-dark-only" src={darkSource(diagram)} width={diagram.width} height={diagram.height} alt={diagram.alt} />
      {diagram.regions.map(([x, y, width, height, label], index) => <span key={label}
        className={index === selected ? 'region selected' : 'region'} aria-hidden="true" onClick={() => setSelected(index)}
        ref={element => {
          if (!element) return;
          element.style.left = x / diagram.width * 100 + '%';
          element.style.top = y / diagram.height * 100 + '%';
          element.style.width = width / diagram.width * 100 + '%';
          element.style.height = height / diagram.height * 100 + '%';
        }} />)}
    </div>
    <div className="region-list" role="group" aria-label="Parts of the diagram">
      {diagram.regions.map(([, , , , label], index) => <button key={label} type="button" className="secondary"
        aria-pressed={index === selected} aria-controls={diagram.id + '-detail'} onClick={() => setSelected(index)}>{label}</button>)}
    </div>
    <figcaption id={diagram.id + '-detail'} className="diagram-detail" aria-live="polite">
      {detail ?? 'Select a part of the diagram, on the image or with the buttons, to read the rule behind it.'}
    </figcaption>
  </figure>;
}

interface SearchResult {semantic: boolean; matches: Array<Scored<Policy>>}

export function PolicyLibrary({policies, databaseMode = false}: Readonly<{policies: Policy[]; databaseMode?: boolean}>) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<SearchResult>();

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = SearchInputSchema.safeParse({query: data.get('query'), mode: data.get('mode')});
    if (!input.success) {
      setResult(undefined);
      setMessage(input.error.issues[0]!.message);
      return;
    }
    const {query: text, mode} = input.data;
    const semantic = mode === 'semantic';
    setBusy(true);
    setResult(undefined);
    setMessage(semantic ? 'Loading model and retrieving passages…' : 'Searching…');
    try {
      const matches = semantic ? await semanticSearch(text, policies, databaseMode) : lexicalSearch(text, policies);
      setResult({semantic, matches});
      setMessage('');
    } catch {
      setMessage(semantic ? (databaseMode ? 'Model or local vector search unavailable. Select the offline keyword baseline and try again.'
        : 'Model unavailable. Select the offline keyword baseline and try again.') : 'Search failed. Reload the page and try again.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Heading title="Policy library" description="Search fictional workplace policies in English or Swedish." />
    <div className="card">
      <form id="search" className="search-form" onSubmit={search}>
        <div className="search-fields">
          <div>
            <label htmlFor="query">Example policy question</label>
            <input id="query" name="query" type="search" maxLength={250} required placeholder="Annual leave or semester" defaultValue="annual leave" />
          </div>
          <div>
            <label htmlFor="mode">Search method</label>
            <select id="mode" name="mode">
              <option value="lexical">Keyword baseline — offline</option>
              <option value="semantic">Hugging Face embeddings — opt in</option>
            </select>
          </div>
        </div>
        <p className="muted">Semantic mode downloads about 135 MB of model files from external hosts and runs them in a browser worker.
          {databaseMode && ' Passage vectors are stored and searched in the local database.'}
          It always returns its three nearest passages, even for an unrelated question. Use fictional queries only.
          Model: {MODEL}, revision {REVISION.slice(0, 7)}.</p>
        <button type="submit" disabled={busy}>Search policies</button>
      </form>
      <div id="results" className="search-results" role="status" aria-live="polite">{message}{result && <>
        <p className="muted">{result.semantic ? 'Nearest passages by embedding similarity (not confidence; always three)' : 'Passages sharing your keywords'}
          {' · '}{result.matches.length} result(s)</p>
        {result.matches.map(policy => <article key={policy.id} className="result-card">
          <h3>{policy.title} <span className="pill">{policy.id}</span></h3><p>{policy.text}</p>
          <p className="muted">{result.semantic ? 'Cosine similarity' : 'Keyword overlap'}: {policy.score.toFixed(3)}</p>
        </article>)}
        {result.matches.length === 0 && <p>No matching passage. Review the source library or rephrase.</p>}
      </>}</div>
    </div>
    <section className="card"><h2>Source library</h2>{policies.map(policy => <details key={policy.id}>
      <summary>{policy.id} · {policy.title}</summary><p>{policy.text}</p>
    </details>)}</section>
  </>;
}

export function BusinessAnalysis() {
  return <>
    <Heading title="Business analysis" description="Offboarding assurance case study and evidence-gated control design." />
    <div className="card">
      <h2>Case study: offboarding assurance</h2>
      <p>Problem: a downstream system may report success without sufficient evidence that the underlying action occurred.</p>
      <p>Proposed process: define mandatory controls, record reported completion, review evidence, then derive overall status.</p>
      <div className="notice">Acceptance criterion: a required task reported as complete without evidence must not result in overall completion.</div>
      <h3>Core assurance controls</h3>
      <ul>
        <li>Accountable owners, verification authority and escalation targets per task</li>
        <li>Prerequisite task dependencies and computed relative deadlines</li>
        <li>Preserved dispute and reopening history without silently clearing prior evidence</li>
        <li>Client-side JSON and Markdown case evidence packet exports</li>
      </ul>
    </div>
    <section className="card"><h2>Offboarding: as-is hypothesis and to-be proposal</h2><DiagramFigure diagram={OFFBOARDING} /></section>
  </>;
}

export function Engineering({databaseMode = false}: Readonly<{databaseMode?: boolean}>) {
  return <>
    <Heading title="Project 0x4852" description="How the lifecycle workspace runs and how its rules are checked." />
    <div className="grid">
      <div className="card"><h2>Domain</h2><p>Pure functions for workflow state, saved-state validation, metrics and the retrieval baseline.</p></div>
      <div className="card"><h2>Application</h2><p>{databaseMode
        ? 'Next.js runs locally with PostgreSQL for synthetic workspace progress.'
        : 'Next.js and React export static files, with synthetic JSON data and local storage.'}</p></div>
      <div className="card"><h2>AI adapter</h2><p>Optional multilingual embeddings via Transformers.js. No API credentials.</p></div>
    </div>
    <div className="card"><h2>Engineering boundaries</h2><ul>
      <li>{databaseMode ? 'Local database persistence has no production authentication or live HRIS integration.'
        : 'No production authentication, server persistence or live HRIS integration.'}</li>
      <li>Evidence is a simulated reference.</li>
      <li>Node tests cover every line and branch of the pure domain rules and task machine, including generated lifecycle paths. Playwright and axe check the five views and offline demo flows. Real embedding inference has been checked locally in Chromium; broader evaluation remains pending.</li>
      <li>Zod validates seed data, saved progress, evidence and search input. XState models task progress and evidence-gated transitions.
        {databaseMode ? ' PostgreSQL and pgvector run locally.' : ' PostgreSQL with pgvector is available in the separate local mode.'}</li>
    </ul></div>
    <section className="card"><h2>How evidence gates closure</h2><DiagramFigure diagram={EVIDENCE_GATE} /></section>
    <section className="card"><h2>Static and local modes</h2><DiagramFigure diagram={SYSTEM} /></section>
  </>;
}
