export function validateLocalDatabaseUrl(connection: string): void {
  let url: URL;
  try {
    url = new URL(connection);
  } catch {
    throw new Error('HUR_DATABASE_URL must be a valid local PostgreSQL connection URL.');
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)
      || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
      || url.searchParams.has('host')) {
    throw new Error('Database mode only accepts a loopback PostgreSQL connection without a host override.');
  }
}
