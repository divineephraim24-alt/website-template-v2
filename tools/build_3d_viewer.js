// tools/build_3d_viewer.js: makes engine/assets/viewer3d.js, the bundled 3D product viewer.
//
//   node tools/build_3d_viewer.js
//
// Only needed if engine/3d/viewer-source.js changes, or to move to a newer Three.js. It works in
// a temporary folder: installs the exact pinned versions below, bundles the viewer source with
// the parts of Three.js it uses into one shrunk file, and copies the result and Three.js's MIT
// licence into engine/assets. Nothing is installed into the toolkit itself.
//
// To update Three.js: change THREE_VERSION to a release at least two weeks old, run this, then
// test a site with a "model3d" block on a phone and on a desktop before saving.

const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

const THREE_VERSION = '0.187.0';
const ESBUILD_VERSION = '0.28.2';
const ROOT = path.resolve(__dirname, '..');
const SOURCE = path.join(ROOT, 'engine', '3d', 'viewer-source.js');
const OUT = path.join(ROOT, 'engine', 'assets', 'viewer3d.js');
const LICENCE = path.join(ROOT, 'engine', 'assets', 'licences', 'three-MIT.txt');

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'viewer3d-'));
try {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  fs.writeFileSync(path.join(work, 'package.json'), '{"private":true}');
  execFileSync(npm, ['install', '--silent', '--no-audit', '--no-fund', `three@${THREE_VERSION}`, `esbuild@${ESBUILD_VERSION}`], { cwd: work, stdio: 'inherit' });
  fs.copyFileSync(SOURCE, path.join(work, 'viewer.js'));
  execFileSync(npx, ['--no-install', 'esbuild', 'viewer.js', '--bundle', '--minify', '--format=esm', '--target=es2020',
    `--banner:js=/* 3D product viewer (engine/3d/viewer-source.js) with Three.js ${THREE_VERSION}, MIT licence: see licences/three-MIT.txt */`,
    '--outfile=viewer3d.js'], { cwd: work, stdio: 'inherit' });
  fs.mkdirSync(path.dirname(LICENCE), { recursive: true });
  fs.copyFileSync(path.join(work, 'viewer3d.js'), OUT);
  fs.copyFileSync(path.join(work, 'node_modules', 'three', 'LICENSE'), LICENCE);
  console.log(`Made ${path.relative(ROOT, OUT)} (${Math.round(fs.statSync(OUT).size / 1024)} KB) with Three.js ${THREE_VERSION}.`);
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
