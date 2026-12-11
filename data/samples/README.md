# 标注样本集（待采集）

用于 `scripts/run_benchmark.js` 的评测输入。当前为空数组，需按以下 schema 填入真实标注样本：

```json
[
  {
    "id": "repo#pr-1",
    "diff": "统一 diff 文本",
    "issues": [{ "file": "src/a.js", "line": 12, "category": "bug" }]
  }
]
```

## 采集要求
- 仅使用 MIT / Apache 等公开许可仓库的 PR diff。
- 每条样本标注真实存在的问题点（0–3 个），记录文件、行号、类别。
- 记录标注者与标注日期；标注有争议时以多数意见为准。
- 不使用任何公司内部或未授权代码。
