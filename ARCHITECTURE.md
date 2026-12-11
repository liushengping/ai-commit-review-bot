# 系统架构

```
  PR/MR 事件                     核心审查流水线
  ├ GitHub Actions          ┌────────────────────────────────┐
  ├ GitLab CI               │ ① 平台适配器统一事件/评论 API  │
  ├ Gitea Actions     ─────▶│ ② diff 解析 + 智能截断          │
  └ Bitbucket Pipelines     │ ③ 文件过滤（skip/review 规则） │
                            │ ④ 规则引擎 + 多模型审查        │
                            │ ⑤ 五维度结构化输出 + 去重      │
                            └────────────┬───────────────────┘
                                         │
                    ┌────────────────────┼──────────────────┐
                    ▼                    ▼                  ▼
              行内评论              审查摘要           自动审批
              （定位到代码行）      （五维度统计）      （无问题时）
```

## 平台抽象层

| 平台 | 适配器 | CI 环境 |
|---|---|---|
| GitHub | `src/platforms/github.js` | GitHub Actions |
| GitLab | `src/platforms/gitlab.js` | GitLab CI |
| Gitea | `src/platforms/gitea.js` | Gitea Actions |
| Bitbucket | `src/platforms/bitbucket.js` | Bitbucket Pipelines |

统一抽象基类 `src/platforms/adapter.js` 定义事件解析、评论发布、审批接口，新增平台只需实现适配器。

## 核心模块

| 模块 | 职责 |
|---|---|
| `core/diff-parser.js` | 解析 unified diff，定位变更行 |
| `core/file-filter.js` | 跳过 lock/二进制/生成文件 |
| `core/ai-client.js` | OpenAI 兼容 + Anthropic 双协议，重试与降级 |
| `core/rule-engine.js` | 可配置的静态规则检查 |
| `core/reviewer.js` | 五维度 prompt、JSON 解析、摘要格式化 |
| `core/review-cache.js` | 评论去重，多次提交只更新 |
| `core/parallel-review.js` | 大 diff 分批并行审查 |
| `core/stats.js` | 审查结果统计 |

## 设计取舍

- **适配器模式**：隔离平台差异，核心审查逻辑完全平台无关。
- **成本控制**：diff 截断、文件过滤、缓存复用三管齐下控制 token 消耗。
- **可降级**：主模型失败自动切换 fallback 模型，指数退避重试。
