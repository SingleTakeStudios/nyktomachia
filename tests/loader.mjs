// Lets plain Node run the game's modules the way Vite does: TypeScript with enums, shaders as text, and JSON without an import attribute. Used by `npm test`.
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
import {transformSync} from 'rolldown/utils';

const module = source => ({format: 'module', shortCircuit: true, source});
registerHooks({
  load(url, context, next) {
    const path = url.startsWith('file:')
      ? fileURLToPath(url.replace(/[?#].*$/, ''))
      : '';
    if (path.includes('/node_modules/')) return next(url, context);
    if (path.endsWith('.glsl'))
      return module(
        `export default ${JSON.stringify(readFileSync(path, 'utf8'))};`,
      );
    if (path.endsWith('.json'))
      return next(url, {
        ...context,
        importAttributes: {...context.importAttributes, type: 'json'},
      });
    if (!path.endsWith('.ts')) return next(url, context);
    const {code, errors} = transformSync(path, readFileSync(path, 'utf8'), {
      lang: 'ts',
      sourcemap: false,
    });
    if (errors.length) throw new SyntaxError(`${path}: ${errors[0].message}`);
    return module(code);
  },
});
