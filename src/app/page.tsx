import {Application} from '../web/application.tsx';
import packageInfo from '../../package.json' with {type: 'json'};

export default function Home() {
  const databaseMode = process.env.HUR_DATABASE_MODE === '1';
  return <Application version={packageInfo.version} databaseMode={databaseMode}
    agentsEnabled={databaseMode && process.env.HUR_DEPARTMENT_AGENTS === '1'} />;
}
