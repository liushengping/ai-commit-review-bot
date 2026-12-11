#!/usr/bin/env node
/**
 * 在标注样本集上跑模型审查评测。
 * 密钥只从环境变量读取，不写入任何输出文件。
 *
 * 用法:
 *   export AI_API_KEY=...
 *   export AI_API_BASE_URL=https://api.example.com/v1
 *   node scripts/run_benchmark.js --model <name> --samples data/samples/samples.json
 *
 * 样本格式: [{ id, diff, issues:[{file,line,category}] }]
 */
const fs = require('fs');
const path = require('path');
const { reviewDiff } = require('../src/core/reviewer');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      args[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    }
  }
  return args;
}

function matchIssue(found, expected) {
  if (expected.file && found.file && !String(found.file).endsWith(expected.file)) return false;
  if (expected.line && found.line && Math.abs(Number(found.line) - Number(expected.line)) > 2) return false;
  return true;
}

async function main() {
  const args = parseArgs(process.argv);
  const model = args.model || process.env.AI_MODEL;
  const samplesFile = args.samples || 'data/samples/samples.json';
  const apiKey = process.env.AI_API_KEY;
  const apiBaseUrl = process.env.AI_API_BASE_URL;

  if (!model || !apiKey || !apiBaseUrl) {
    console.error('Missing: --model or AI_MODEL, AI_API_KEY, AI_API_BASE_URL');
    process.exit(1);
  }
  if (!fs.existsSync(samplesFile)) {
    console.error(`Samples not found: ${samplesFile}`);
    process.exit(1);
  }

  const samples = JSON.parse(fs.readFileSync(samplesFile, 'utf8'));
  const results = [];
  let totalFound = 0, totalMatched = 0, totalExpected = 0, totalMs = 0;

  for (const sample of samples) {
    const start = Date.now();
    let review;
    try {
      review = await reviewDiff({
        diffText: sample.diff,
        language: 'zh',
        provider: process.env.AI_PROVIDER || 'openai',
        apiKey,
        apiBaseUrl,
        model,
        fallbackModel: process.env.AI_FALLBACK_MODEL || '',
      });
    } catch (e) {
      console.error(`[${sample.id}] API error: ${e.message}`);
      continue;
    }
    const elapsed = Date.now() - start;
    const found = Array.isArray(review.issues) ? review.issues : [];
    const expected = Array.isArray(sample.issues) ? sample.issues : [];
    let matched = 0;
    for (const exp of expected) {
      if (found.some(f => matchIssue(f, exp))) matched++;
    }
    totalFound += found.length;
    totalMatched += matched;
    totalExpected += expected.length;
    totalMs += elapsed;

    results.push({
      id: sample.id,
      expected: expected.length,
      found: found.length,
      matched,
      latency_ms: elapsed,
    });
    console.log(`[${sample.id}] expected=${expected.length} found=${found.length} matched=${matched} ${elapsed}ms`);
  }

  const n = results.length || 1;
  const summary = {
    model,
    samples_run: results.length,
    detection_rate: totalExpected ? +(totalMatched / totalExpected).toFixed(3) : 0,
    false_positive_rate: totalFound ? +((totalFound - totalMatched) / totalFound).toFixed(3) : 0,
    avg_latency_ms: Math.round(totalMs / n),
    token_cost: '需按 provider 用量接口或响应 usage 字段补充，本脚本不臆测单价',
    results,
    note: '密钥未写入输出；本结果仅在样本集与模型版本确定后有效',
  };

  const outDir = path.join(__dirname, '..', 'results');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${model.replace(/[^\w.-]/g, '_')}.json`);
  fs.writeFileSync(outFile, JSON.stringify(summary, null, 2));
  console.log('\n' + JSON.stringify(summary, null, 2));
  console.log('\nwritten:', outFile);
}

main().catch(e => { console.error(e); process.exit(1); });
