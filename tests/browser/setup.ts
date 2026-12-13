import {once} from 'node:events';
import {createStaticServer} from '../../scripts/server.ts';

export default async function setup() {
  const server = createStaticServer();
  server.listen(Number(process.env.HUR_TEST_PORT ?? '4173'), '127.0.0.1');
  await once(server, 'listening');
  return async () => {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
  };
}
