// "node --test test/" runs this file in Node 22, which treats a folder as one module. It loads each test file.
import fs from 'node:fs';
for (const f of fs.readdirSync(new URL('.', import.meta.url)).filter((x) => x.endsWith('.test.mjs')).sort()) await import('./' + f);
