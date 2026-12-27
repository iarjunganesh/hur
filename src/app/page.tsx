import {Application} from '../web/application.tsx';
import {BriefingProviderSchema} from '../web/lib/briefing.ts';
import packageInfo from '../../package.json' with {type: 'json'};

export default function Home() {
  const databaseMode = process.env.HUR_DATABASE_MODE === '1';
  const briefing = BriefingProviderSchema.safeParse(process.env.HUR_CASE_BRIEFING);
  return <Application version={packageInfo.version} databaseMode={databaseMode}
    agentsEnabled={databaseMode && process.env.HUR_DEPARTMENT_AGENTS === '1'}
    briefingProvider={databaseMode ? briefing.data : undefined} />;
}
