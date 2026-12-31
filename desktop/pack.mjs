// Packs dist/ and Electron into apps. Usage: node pack.mjs [darwin-arm64 darwin-x64 win32-x64 linux-x64 | all]     Without an argument, for this computer. They end up in desktop/out/.
import {packager} from '@electron/packager';
import {execFileSync} from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  readFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)),
  dist = join(here, '../dist'),
  ALL = ['darwin-arm64', 'darwin-x64', 'win32-x64', 'linux-x64'],
  asked = process.argv.slice(2);
const targets =
    asked[0] === 'all'
      ? ALL
      : asked.length
        ? asked
        : [`${process.platform}-${process.arch}`],
  wrong = targets.filter(t => !ALL.includes(t));
if (wrong.length)
  throw new Error(`Unknown: ${wrong}. Choose from ${ALL.join(', ')} or all.`);
if (!existsSync(join(dist, 'index.html')))
  throw new Error('Build the game first: npm run build');
const {name, productName, version} = JSON.parse(
    readFileSync(join(here, 'package.json'), 'utf8'),
  ),
  electron = JSON.parse(
    readFileSync(join(here, 'node_modules/electron/package.json'), 'utf8'),
  ).version;

const app = mkdtempSync(join(tmpdir(), 'nyktomachia-'));
try {
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({
      name,
      productName,
      version,
      type: 'module',
      main: 'main.mjs',
    }),
  );
  cpSync(join(here, 'main.mjs'), join(app, 'main.mjs'));
  cpSync(join(here, 'icon.png'), join(app, 'icon.png'));
  cpSync(dist, join(app, 'game'), {recursive: true});
  cpSync(join(here, '../LICENSE'), join(app, 'LICENSE'));
  for (const target of targets) {
    const [platform, arch] = target.split('-'),
      [out] = await packager({
        dir: app,
        name: productName,
        platform,
        arch,
        electronVersion: electron,
        out: join(here, 'out'),
        overwrite: true,
        prune: false,
        asar: false,
        icon: join(here, 'icon'),
        appBundleId: 'com.singletakestudios.nyktomachia',
        appCategoryType: 'public.app-category.action-games',
        quiet: true,
      });
    if (platform === 'darwin' && process.platform === 'darwin')
      execFileSync(
        'codesign',
        ['--force', '--deep', '--sign', '-', join(out, `${productName}.app`)],
        {stdio: 'pipe'},
      ); // sealed for this Mac only: without an Apple certificate others have to allow it by hand
    console.log(out);
  }
} finally {
  rmSync(app, {recursive: true, force: true});
}
