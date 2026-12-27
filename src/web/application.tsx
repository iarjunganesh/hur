'use client';

import {useEffect, useRef, useState} from 'react';
import type {MouseEvent, ReactNode} from 'react';
import type {Seed} from './lib/domain.ts';
import {SeedSchema} from './lib/schemas.ts';
import {BrowserWorkspaceRepository, DatabaseWorkspaceRepository} from './lib/repository.ts';
import type {BriefingProvider} from './lib/briefing.ts';
import type {WorkspaceCommand} from './lib/schemas.ts';
import type {Workspace, WorkspaceRepository} from './lib/workspace.ts';
import {Lifecycle} from './lifecycle.tsx';
import {PaletteSelect, ThemeToggle} from './theme-toggle.tsx';
import {BusinessAnalysis, Engineering, PolicyLibrary, Workforce} from './views.tsx';

const navigation = [
  ['lifecycle', 'Lifecycle'],
  ['overview', 'Workforce'],
  ['knowledge', 'Policies'],
  ['business-analysis', 'Business analysis'],
  ['engineering', 'Engineering'],
] as const;
type View = (typeof navigation)[number][0];

const navIcons: Record<View, ReactNode> = {
  lifecycle: <><rect x="2.5" y="2.5" width="11" height="11" rx="2" /><path d="M5.5 8l1.7 1.7L10.8 6" /></>,
  overview: <><circle cx="6" cy="5.5" r="2.2" /><path d="M2.2 13c.4-2 2-3.2 3.8-3.2s3.4 1.2 3.8 3.2" /><circle cx="11.5" cy="6.2" r="1.7" /><path d="M11.3 9.8c1.3.2 2.4 1.1 2.7 2.7" /></>,
  knowledge: <><path d="M3 3.2h4.2c1 0 1.8.8 1.8 1.8v8.2c0-.8-.7-1.4-1.5-1.4H3V3.2Z" /><path d="M13 3.2H8.8c-1 0-1.8.8-1.8 1.8v8.2c0-.8.7-1.4 1.5-1.4H13V3.2Z" /></>,
  'business-analysis': <><path d="M3 13V7.5M8 13V3.5M13 13V5.8" /><path d="M2 13h12" /></>,
  engineering: <><path d="M5.5 5 2.5 8l3 3M10.5 5l3 3-3 3M9 3.5l-2 9" /></>,
};
interface Route {view: View; caseId?: string}
interface Session {seed: Seed; workspace: Workspace; notice: string; version: number; repository: WorkspaceRepository}

function readRoute(): Route {
  const [name, caseId] = location.hash.slice(1).split('/');
  const view = navigation.find(([key]) => key === name)?.[0] ?? 'lifecycle';
  return {view, caseId: view === 'lifecycle' ? caseId : undefined};
}

async function loadSession(signal: AbortSignal, databaseMode: boolean): Promise<Session> {
  const response = await fetch('/data/seed.json', {signal});
  if (!response.ok) throw new Error('Seed unavailable');
  const seed = SeedSchema.parse(await response.json());
  const repository = databaseMode ? new DatabaseWorkspaceRepository(seed, signal) : new BrowserWorkspaceRepository(seed);
  const stored = await repository.load();
  return {seed, repository, ...stored, notice: stored.notice ?? ''};
}

export function Application({version, databaseMode, agentsEnabled, briefingProvider}: Readonly<{
  version: string; databaseMode: boolean; agentsEnabled: boolean; briefingProvider?: BriefingProvider;
}>) {
  const [session, setSession] = useState<Session>();
  const [unavailable, setUnavailable] = useState(false);
  const [route, setRoute] = useState<Route>({view: 'lifecycle'});
  const [homeReset, setHomeReset] = useState(0);
  const main = useRef<HTMLElement>(null);
  const moveFocus = useRef(false);
  const saving = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const navigate = () => {
      moveFocus.current = true;
      setRoute(readRoute());
    };
    setRoute(readRoute());
    window.addEventListener('hashchange', navigate);
    window.addEventListener('popstate', navigate);
    void loadSession(controller.signal, databaseMode).then(result => {
      if (!controller.signal.aborted) setSession(result);
    }).catch(() => {
      if (!controller.signal.aborted) setUnavailable(true);
    });
    return () => {
      controller.abort();
      window.removeEventListener('hashchange', navigate);
      window.removeEventListener('popstate', navigate);
    };
  }, [databaseMode]);

  useEffect(() => {
    if (!session || !moveFocus.current) return;
    moveFocus.current = false;
    const target = route.caseId ? main.current?.querySelector<HTMLElement>('#case-heading') : null;
    if (target) {
      target.focus();
    } else {
      window.scrollTo({top: 0, behavior: 'auto'});
      main.current?.focus({preventScroll: true});
    }
  }, [route, session, homeReset]);

  async function execute(command: WorkspaceCommand) {
    if (!session) throw new Error('The workspace is unavailable.');
    if (saving.current) throw new Error('Wait for the current change to finish.');
    saving.current = true;
    try {
      const result = await session.repository.execute(command, session.version);
      setSession({...session, workspace: result.workspace, version: result.version, notice: command.type === 'reset' ? '' : session.notice});
      return {saved: result.saved !== false, caseId: result.caseId, agentOutcome: result.agentOutcome, orchestration: result.orchestration};
    } finally {
      saving.current = false;
    }
  }

  async function brief(caseId: string) {
    if (!session?.repository.brief) throw new Error('Case briefings need the local server.');
    return session.repository.brief(caseId, session.version);
  }

  function selectCase(caseId: string): void {
    history.replaceState(null, '', '#lifecycle/' + caseId);
    moveFocus.current = true;
    setRoute({view: 'lifecycle', caseId});
  }

  function goHome(event: MouseEvent<HTMLAnchorElement>): void {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (location.pathname !== '/' || location.search || location.hash) history.pushState(null, '', '/');
    moveFocus.current = true;
    setRoute({view: 'lifecycle'});
    setHomeReset(count => count + 1);
  }

  return <>
    <a className="skip-link" href="#main" onClick={event => {
      event.preventDefault();
      main.current?.focus();
    }}>Skip to content</a>
    <header>
      <a className="brand" href="/" onClick={goHome}>
        <img className="theme-light-only" src="/assets/brand/logo-light.svg" width={95} height={44} alt="HuR" />
        <img className="theme-dark-only" src="/assets/brand/logo-dark.svg" width={95} height={44} alt="HuR" />
        <small>Workforce operations</small>
      </a>
      <div className="header-tools">
        <span className="tag">Synthetic workspace</span>
        <PaletteSelect />
        <ThemeToggle />
      </div>
    </header>
    <div className="layout">
      <aside>
        <nav aria-label="Main navigation">
          {navigation.map(([view, label]) => <a key={view} href={'#' + view}
            className={view === route.view ? 'active' : undefined}
            aria-current={view === route.view ? 'page' : undefined}>
            <svg className="nav-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor"
              strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{navIcons[view]}</svg>
            <span>{label}</span>
          </a>)}
        </nav>
        <div className="side-note">Version <span data-version="">{version}</span> · Local demo</div>
      </aside>
      <main id="main" tabIndex={-1} ref={main}>
        <noscript>Enable JavaScript to run this synthetic demo.</noscript>
        {unavailable && <div className="notice warn" role="alert">
          {databaseMode ? 'The local database workspace could not be loaded. Check the server and database, then reload.'
            : <>The synthetic demo data could not be loaded. Reload the page. If you run it locally, start it with <code>npm run dev</code>.</>}
        </div>}
        {session?.notice && <div className="notice warn" role="status">{session.notice}</div>}
        {session && <>
          <Lifecycle hidden={route.view !== 'lifecycle'} caseId={route.caseId} resetCount={homeReset} seed={session.seed}
            workspace={session.workspace} execute={execute} databaseMode={databaseMode} agentsEnabled={agentsEnabled}
            briefingProvider={briefingProvider} brief={brief} selectCase={selectCase} />
          {route.view === 'overview' && <Workforce seed={session.seed} workspace={session.workspace} />}
          {route.view === 'knowledge' && <PolicyLibrary policies={session.seed.policies} databaseMode={databaseMode} />}
          {route.view === 'business-analysis' && <BusinessAnalysis />}
          {route.view === 'engineering' && <Engineering databaseMode={databaseMode} />}
        </>}
      </main>
    </div>
    <footer>HuR · Sweden · No real employee data · <a href="https://github.com/iarjunganesh/hur/blob/main/huggingface/dataset/README.md#names">Names: Statistics Sweden, CC BY 4.0</a> · Prototype HR software · <a href="https://github.com/iarjunganesh/hur">Source code, AGPL-3.0</a></footer>
  </>;
}
