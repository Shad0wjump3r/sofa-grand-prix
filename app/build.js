// Creates dist/Sofa Grand Prix-win32-x64/Sofa Grand Prix.exe and a zip of it for selling.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { packager } from '@electron/packager';

const { productName, version } = JSON.parse(readFileSync('package.json', 'utf8'));

// The licences of everything the game contains ask for their text to travel with it.
// Electron and Chromium bring their own files.
function notices() {
  const seen = new Map();
  const visit = (name, from) => {
    let dir = null;
    for (let at = from; !dir; at = path.dirname(at)) {
      const here = path.join(at, 'node_modules', name);
      if (existsSync(path.join(here, 'package.json'))) dir = here;
      else if (at === path.dirname(at)) return; // optional and not installed
    }
    if (seen.has(dir)) return;
    const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)/i.test(f));
    seen.set(dir, `${pkg.name} ${pkg.version} (${pkg.license})\n\n${file ? readFileSync(path.join(dir, file), 'utf8').trim() : `No licence text in the package. ${pkg.homepage ?? ''}`}`);
    for (const d of Object.keys(pkg.dependencies ?? {})) visit(d, dir);
  };
  for (const d of Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies)) visit(d, process.cwd());
  return [...seen.values()].join(`\n\n${'-'.repeat(70)}\n\n`);
}

// Windows 11 with Smart App Control only runs new programs that are signed, libraries included.
// SIGN_THUMBPRINT names the certificate in the Windows certificate store.
const thumbprint = process.env.SIGN_THUMBPRINT?.replace(/\s/g, '');
const windowsSign = thumbprint && {
  signWithParams: ['/sha1', thumbprint], hashes: ['sha256'], description: productName,
  timestampServer: process.env.SIGN_TIMESTAMP ?? 'http://time.certum.pl', // keeps old builds valid when the certificate ends
};

const [dir] = await packager({
  dir: '.', out: 'dist', overwrite: true, platform: 'win32', arch: 'x64', asar: true, prune: true,
  ...(windowsSign && { windowsSign }),
  icon: 'app/icon.ico', appCopyright: 'Copyright (C) 2026 Shad0wjump3r, GPL-3.0',
  ignore: [/^\/(docs|tests|dist|pictures|\.github)($|\/)/, /^\/(start\.bat|README\.md|\.gitignore|\.gitattributes)$/],
});
writeFileSync(path.join(dir, 'Third-party licences.txt'), `${productName} uses the work of others:\n\n${notices()}\n`.replace(/\r?\n/g, '\r\n'));
copyFileSync('LICENSE', path.join(dir, 'Sofa Grand Prix licence.txt')); // the file LICENSE there is Electron's
copyFileSync('app/How to play.txt', path.join(dir, 'How to play.txt'));

const zip = path.join('dist', `${productName.replaceAll(' ', '-')}-${version}-windows.zip`);
rmSync(zip, { force: true });
execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-a', '-c', '-f', zip, '-C', 'dist', path.basename(dir)]);
console.log(`Ready: ${dir}\nTo upload: ${zip}\n${thumbprint ? 'Signed.' : 'NOT signed: PCs with Smart App Control will block it.'}`);
