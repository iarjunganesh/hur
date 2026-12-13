import type {NextConfig} from 'next';

const config: NextConfig = {
  output: 'export',
  poweredByHeader: false,
  typescript: {tsconfigPath: 'tsconfig.next.json'},
};

export default config;
