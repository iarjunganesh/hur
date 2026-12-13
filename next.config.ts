import type {NextConfig} from 'next';

const config: NextConfig = {
  output: process.env.HUR_DATABASE_MODE === '1' ? undefined : 'export',
  distDir: process.env.HUR_DATABASE_MODE === '1' ? '.next-db' : '.next',
  poweredByHeader: false,
  typescript: {tsconfigPath: 'tsconfig.next.json'},
};

export default config;
