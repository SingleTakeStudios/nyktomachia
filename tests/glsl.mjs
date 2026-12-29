// Lets plain Node load shader files as text, the way Vite does for `?raw`. Used by `npm test`.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({
  load(url, context, next) {
    if (!/\.glsl(\?|$)/.test(url)) return next(url, context);
    return { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(readFileSync(new URL(url), 'utf8'))};` };
  },
});
