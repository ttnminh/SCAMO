import { existsSync, readFileSync } from 'node:fs';
import Landing from './Landing';

// The page reads these facts at build time. Run `npm run extension` before `npm run build`.
const manifest = JSON.parse(readFileSync('extension/manifest.json', 'utf8'));
const download = existsSync('public/downloads/scamo-extension.zip') ? '/downloads/scamo-extension.zip' : null;

export default function Page() {
  return <Landing download={download} version={manifest.version} />;
}
