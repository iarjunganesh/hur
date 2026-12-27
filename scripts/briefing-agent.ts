import {modelEndpoints} from '../src/server/briefing-model.ts';
import {BriefingProviderSchema} from '../src/web/lib/briefing.ts';
import {serveBriefingAgent} from './lib/briefing-server.ts';

const provider = BriefingProviderSchema.parse(process.argv[2]);
const apiKey = provider === 'nvidia' ? process.env.NVIDIA_API_KEY?.trim() : undefined;
if (provider === 'nvidia' && !apiKey) throw new Error('Set NVIDIA_API_KEY before using the hosted briefing model.');
serveBriefingAgent(provider, {...modelEndpoints[provider], apiKey});
