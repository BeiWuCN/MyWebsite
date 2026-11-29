import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const index = new URL('index.html', root);
const html = await readFile(index, 'utf8');
const urls = new Set(html.match(/(?<=")(?:\.\/)?(?:css|js)\/[\w-]+\.(?:css|js)(?:\?v=[a-f0-9]+)?(?=")/g));

let result = html;
for (const url of urls) {
  const [path] = url.split('?');
  const bytes = await readFile(new URL(path, root));
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  result = result.replaceAll('"' + url + '"', '"' + path + '?v=' + version + '"');
}

if (result !== html) await writeFile(index, result);
