import { writeFile } from 'node:fs/promises';
import { describeApi } from './describe-api.ts';

await writeFile(new URL('../../docs/api/openapi.json', import.meta.url), await describeApi());
