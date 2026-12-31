// node bench.mjs [--engines pix2text,tesseract,cloud] [--samples samples]
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {engines} from './engines.mjs';
import {judge, quantile} from './score.mjs';

const {values} = parseArgs({options: {engines: {type: 'string', default: 'tesseract'}, samples: {type: 'string', default: 'samples'}}});
const manifest = path.join(values.samples, 'manifest.json');
if (!fs.existsSync(manifest)) throw new Error(`${manifest} not found. Run "npm run example" or see README.md`);
const samples = JSON.parse(fs.readFileSync(manifest, 'utf8'));
const report = {};

for (const name of values.engines.split(',')) {
  if (!engines[name]) throw new Error(`unknown engine ${name}, choose from ${Object.keys(engines).join(', ')}`);
  let started = performance.now();
  const engine = await engines[name]();
  const init = Math.round(performance.now() - started);
  await engine.read(path.join(values.samples, samples[0].file)).catch(() => {}); // warm-up, not counted
  const runs = [];
  for (const sample of samples) {
    started = performance.now();
    let text = '', error = null;
    try { text = await engine.read(path.join(values.samples, sample.file)); } catch (e) { error = e.message; }
    runs.push({...sample, text, error, ms: Math.round(performance.now() - started), ...judge(sample, text), ...(error && {exact: false})});
  }
  await engine.close?.();
  const formulas = runs.filter((r) => r.latex), empty = runs.filter((r) => !r.latex);
  console.log(`\n${name}: exact ${formulas.filter((r) => r.exact).length}/${formulas.length}, silent on non-formulas ${empty.filter((r) => r.exact).length}/${empty.length}, ` +
    `start ${init} ms, median ${quantile(runs.map((r) => r.ms), 0.5)} ms, p95 ${quantile(runs.map((r) => r.ms), 0.95)} ms, errors ${runs.filter((r) => r.error).length}`);
  for (const r of runs) console.log(`  ${r.exact ? 'ok ' : 'NO '} ${r.file.padEnd(16)} want ${JSON.stringify(r.latex ?? '')} got ${JSON.stringify(r.error ?? r.text)}`);
  report[name] = {init, runs};
}
fs.mkdirSync('results', {recursive: true});
fs.writeFileSync('results/report.json', JSON.stringify(report, null, 2));
process.exit(0);
