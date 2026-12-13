'use client';

import {useEffect, useRef, useState} from 'react';
import type {Seed} from './lib/domain.ts';
import {SeedSchema} from './lib/schemas.ts';
import {newWorkspace, restoreWorkspace} from './lib/workspace.ts';
import type {Workspace} from './lib/workspace.ts';
import {Lifecycle} from './lifecycle.tsx';
import {BusinessAnalysis, Engineering, PolicyLibrary, Workforce} from './views.tsx';

const storageKey = 'hur-demo-v1';
const navigation = [
  ['lifecycle', 'Lifecycle'],
  ['overview', 'Workforce'],
  ['knowledge', 'Policies'],
  ['business-analysis', 'Business analysis'],
  ['engineering', 'Engineering'],
] as const;
type View = (typeof navigation)[number][0];
interface Route {view: View; caseId?: string}
interface Session {seed: Seed; workspace: Workspace; notice: string}

function readRoute(): Route {
  const [name, caseId] = location.hash.slice(1).split('/');
  const view = navigation.find(([key]) => key === name)?.[0] ?? 'lifecycle';
  return {view, caseId: view === 'lifecycle' ? caseId : undefined};
}

async function loadSession(signal: AbortSignal): Promise<Session> {
  const response = await fetch('/data/seed.json', {signal});
  if (!response.ok) throw new Error('Seed unavailable');
  const seed = SeedSchema.parse(await response.json());
  const workspace = newWorkspace(seed);
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved === null) return {seed, workspace, notice: ''};
    const restored = restoreWorkspace(saved, seed);
    if (restored) return {seed, workspace: restored, notice: ''};
    return {seed, workspace, notice: 'Saved demo state in this browser was unreadable or out of date, so the synthetic workspace was restored.'};
  } catch {
    return {seed, workspace, notice: 'Saved demo state in this browser could not be read, so the synthetic workspace was restored.'};
  }
}

export function Application({version}: Readonly<{version: string}>) {
  const [session, setSession] = useState<Session>();
  const [unavailable, setUnavailable] = useState(false);
  const [route, setRoute] = useState<Route>({view: 'lifecycle'});
  const main = useRef<HTMLElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const navigate = () => {
      moveFocus.current = true;
      setRoute(readRoute());
    };
    setRoute(readRoute());
    window.addEventListener('hashchange', navigate);
    void loadSession(controller.signal).then(result => {
      if (!controller.signal.aborted) setSession(result);
    }).catch(() => {
      if (!controller.signal.aborted) setUnavailable(true);
    });
    return () => {
      controller.abort();
      window.removeEventListener('hashchange', navigate);
    };
  }, []);

  useEffect(() => {
    if (!session || !moveFocus.current) return;
    moveFocus.current = false;
    const target = route.caseId ? main.current?.querySelector<HTMLElement>('#case-heading') : null;
    (target ?? main.current)?.focus();
  }, [route, session]);

  function save(workspace: Workspace, reset = false): boolean {
    setSession(current => current && {...current, workspace, notice: reset ? '' : current.notice});
    try {
      localStorage.setItem(storageKey, JSON.stringify(workspace));
      return true;
    } catch {
      return false;
    }
  }

  function selectCase(caseId: string): void {
    history.replaceState(null, '', '#lifecycle/' + caseId);
    moveFocus.current = true;
    setRoute({view: 'lifecycle', caseId});
  }

  return <>
    <a className="skip-link" href="#main" onClick={event => {
      event.preventDefault();
      main.current?.focus();
    }}>Skip to content</a>
    <header>
      <a className="brand" href="#lifecycle">
        <img src="/assets/brand/logo-light.svg" width={95} height={44} alt="HuR" />
        <small>Workforce operations</small>
      </a>
      <span className="tag">Synthetic workspace</span>
    </header>
    <div className="layout">
      <aside>
        <nav aria-label="Main navigation">
          {navigation.map(([view, label]) => <a key={view} href={'#' + view}
            className={view === route.view ? 'active' : undefined}
            aria-current={view === route.view ? 'page' : undefined}>{label}</a>)}
        </nav>
        <div className="side-note">Version <span data-version="">{version}</span> · Local demo</div>
      </aside>
      <main id="main" tabIndex={-1} ref={main}>
        <noscript>Enable JavaScript to run this synthetic demo.</noscript>
        {unavailable && <div className="notice warn" role="alert">
          The synthetic demo data could not be loaded. Reload the page. If you run it locally, start it with <code>npm run dev</code>.
        </div>}
        {session?.notice && <div className="notice warn" role="status">{session.notice}</div>}
        {session && <>
          <Lifecycle hidden={route.view !== 'lifecycle'} caseId={route.caseId} seed={session.seed}
            workspace={session.workspace} save={save} selectCase={selectCase} />
          {route.view === 'overview' && <Workforce seed={session.seed} workspace={session.workspace} />}
          {route.view === 'knowledge' && <PolicyLibrary policies={session.seed.policies} />}
          {route.view === 'business-analysis' && <BusinessAnalysis />}
          {route.view === 'engineering' && <Engineering />}
        </>}
      </main>
    </div>
    <footer>HuR · Sweden · No real employee data · <a href="https://github.com/iarjunganesh/hur/blob/main/huggingface/dataset/README.md#names">Names: Statistics Sweden, CC BY 4.0</a> · Prototype HR software · <a href="https://github.com/iarjunganesh/hur">Source code, AGPL-3.0</a></footer>
  </>;
}
