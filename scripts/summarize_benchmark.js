#!/usr/bin/env node
/** 汇总 results/<model>.json 成对比表（Markdown 输出到 stdout）。 */
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'results');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json') && !['metrics.json'].includes(f));

if (!files.length) {
  console.log('No benchmark result JSON found. Run scripts/run_benchmark.js first.');
  process.exit(0);
}

const rows = [];
for (const f of files) {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (!d.model) continue;
    rows.push(d);
  } catch (e) { /* skip invalid */ }
}

console.log('| Model | Samples | Detection | False positive | Avg latency |');
console.log('|---|---:|---:|---:|---:|');
for (const d of rows) {
  console.log(`| ${d.model} | ${d.samples_run} | ${(d.detection_rate * 100).toFixed(1)}% | ${(d.false_positive_rate * 100).toFixed(1)}% | ${d.avg_latency_ms}ms |`);
}
console.log('\n> 数据源：各模型 results/<model>.json，由 run_benchmark.js 在同一标注样本集上生成。');
console.log('> token 成本字段需按实际 provider 用量补充，脚本不臆测单价。');
