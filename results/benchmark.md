# Benchmark：跨平台 AI 代码审查

本文分两部分：**已核验结果**（可在任意 CI 复现）与**评测方案**（需配置模型密钥后运行）。不虚构任何模型对比数字。

## 一、已核验结果：工程正确性

在本地 Node.js v22 环境运行 `npm test` 的真实输出：

| 指标 | 数值 |
|---|---|
| 测试用例 | 108 |
| 测试套件 | 30 |
| 通过 | 108 |
| 失败 | 0 |
| 耗时 | ~0.6s |

复现：`npm install && npm test`。测试中修复了一处可移植性问题：`commands.test.js` 原先用硬编码 `/tmp/test-fp` 并在结束时 `fs.rmSync` 清理，改为 `fs.mkdtempSync(path.join(os.tmpdir(), ...))` 生成系统临时目录，避免不同环境下路径约定差异导致清理失败。

这覆盖的是**工程正确性**（diff 解析、配置加载、规则引擎、文件过滤、缓存、通知、统计、命令），不包含模型输出质量——后者见下节。

## 二、评测方案：模型审查质量（待运行）

> 本节是**实验设计**，不是结论。需配置 API key 后按脚本运行，产出真实数字再回填。

### 评测问题

在统一样本集上，不同模型（MiMo / Claude / GPT / DeepSeek）的五维度审查在 Bug 检出率、误报率、单 PR token 成本、延迟上如何权衡？

### 样本集

- 来源：公开许可（MIT/Apache）仓库的真实 PR diff，标注其中真实存在的问题。
- 规模目标：20–30 个 PR，每个标注 0–3 个问题点及类别。
- 数据卡：`data/samples/README.md`（待建），字段：repo、pr_number、diff_url、license、issues、annotator。

### 指标定义

- **检出率** = 标注问题中被模型指出且行号/文件匹配的比例
- **误报率** = 模型指出但不在标注集中的问题 / 模型指出问题总数
- **token 成本** = 输入 + 输出 token × 对应模型单价
- **延迟** = 从请求到结构化输出的墙钟时间

### 运行方式

```bash
export AI_API_KEY=...        # 你的模型密钥，不入库
export AI_API_BASE_URL=...   # OpenAI 兼容端点
node scripts/run_benchmark.js --model <name> --samples data/samples/samples.json
```

输出 `results/<model>.json`，再由 `scripts/summarize_benchmark.js` 汇总成上表。

### 状态

- [ ] 样本集采集与标注
- [ ] 各模型跑分
- [ ] 汇总对比表与结论回填

（`run_benchmark.js` 与 `summarize_benchmark.js` 见 `scripts/`，可在样本集就绪后直接运行。）
