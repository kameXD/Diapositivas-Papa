const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'etica-lo-'));
try {
  execFileSync('soffice', [
    '-env:UserInstallation=' + pathToFileURL(path.join(tmp, 'profile')).href,
    '--headless', '--convert-to', 'pdf', '--outdir', tmp,
    path.join(root, 'Presentacion_Etica.pptx'),
  ], { stdio: 'inherit', env: { ...process.env, XDG_CACHE_HOME: path.join(tmp, 'cache') } });
  const output = path.join(tmp, 'Presentacion_Etica.pdf');
  const info = execFileSync('pdfinfo', [output], { encoding: 'utf8' });
  if (!/^Pages:\s+24$/m.test(info)) throw new Error('La exportación no contiene 24 páginas.');
  fs.copyFileSync(output, path.join(root, 'Presentacion_Etica.pdf'));
  const html = path.join(root, 'index.html');
  const markup = fs.readFileSync(html, 'utf8');
  fs.writeFileSync(html, markup.replace('<!-- PDF -->', '<a href="Presentacion_Etica.pdf" download>Descargar PDF</a>'));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
