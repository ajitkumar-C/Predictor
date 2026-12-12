import { resolve } from 'path';
import { defineConfig } from 'vite';
import fs from 'fs';

const inputs = {
  main: resolve(__dirname, 'index.html'),
  privacy: resolve(__dirname, 'privacy-policy.html'),
  terms: resolve(__dirname, 'terms-and-conditions.html'),
  contact: resolve(__dirname, 'contact-us.html'),
  neetMarksVsRank: resolve(__dirname, 'neet-marks-vs-rank-2026.html'),
  jeeMainMarksVsPercentile: resolve(__dirname, 'jee-main-marks-vs-percentile-2026.html'),
  aiimsMbbsCutoff: resolve(__dirname, 'aiims-mbbs-cutoff-2026.html')
};

// Dynamically auto-register all generated pSEO, State Quota & Marks-to-College pages
const pSeoFolders = [
  { dir: 'cutoffs', prefix: 'cutoff_' },
  { dir: 'state-quota', prefix: 'state_' },
  { dir: 'marks-vs-rank', prefix: 'score_' }
];

for (const folder of pSeoFolders) {
  const folderPath = resolve(__dirname, folder.dir);
  if (fs.existsSync(folderPath)) {
    const htmlFiles = fs.readdirSync(folderPath).filter(f => f.endsWith('.html'));
    for (const file of htmlFiles) {
      const key = folder.prefix + file.replace('.html', '').replace(/[^a-zA-Z0-9_]/g, '_');
      inputs[key] = resolve(folderPath, file);
    }
  }
}

export default defineConfig({
  plugins: [],
  build: {
    rollupOptions: {
      input: inputs
    }
  }
});
