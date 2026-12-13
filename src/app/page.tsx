import {Application} from '../web/application.tsx';
import packageInfo from '../../package.json' with {type: 'json'};

export default function Home() {
  return <Application version={packageInfo.version} databaseMode={process.env.HUR_DATABASE_MODE === '1'} />;
}
