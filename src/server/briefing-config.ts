import {BriefingProviderSchema} from '../web/lib/briefing.ts';
import type {BriefingProvider} from '../web/lib/briefing.ts';

const KEY = 'NVIDIA_API_KEY';
type Environment = Readonly<Record<string, string | undefined>>;

/** Briefings stay off unless the launcher names a provider; a key on the machine never enables them. */
export function briefingProvider(args: readonly string[], env: Environment): BriefingProvider | undefined {
  const flags = args.filter(arg => arg === '--briefing' || arg.startsWith('--briefing='));
  if (flags.length === 0) return undefined;
  const provider = BriefingProviderSchema.safeParse(flags[0]?.slice('--briefing='.length));
  if (flags.length > 1 || !provider.success) throw new Error('Use --briefing=local or --briefing=nvidia.');
  if (!args.includes('--agents')) throw new Error('Case briefings need --agents.');
  if (provider.data === 'nvidia' && !env[KEY]?.trim()) throw new Error(`Set ${KEY} before using --briefing=nvidia.`);
  return provider.data;
}

/** Windows variable names ignore case, so every spelling is removed. */
export function withoutNvidiaKey(env: Environment): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(env).filter(([name]) => name.toUpperCase() !== KEY)) as NodeJS.ProcessEnv;
}
