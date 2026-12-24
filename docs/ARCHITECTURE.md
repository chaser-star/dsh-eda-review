# ARCHITECTURE — 组件、数据流与集成指南

面向「基于本包做一个软件」的场景：说明各层职责、如何复用、从哪里扩展。

## 1. 组件全景

```
skills/*/SKILL.md   （5 个：通用 / RF / SI / HV-Surge / SMPS）
        │ readFile(utf8) + parseSkillMarkdown
        ▼
index.js  apply(ctx) → ctx.skills.registerProvider(create)
        │   list() → candidates（不含 content）
        │   get({name}) → definition（含 content）
        ▼
DSH 宿主（或你自己的 orchestrator：选技能 → 把 SKILL.md 当指令 → 调模型）
        │
        ├── lib/frontmatter.mjs    frontmatter 解析（yaml 可选 + 内置兜底）
        ├── lib/sim-contract.mjs   job/result 校验器（validateSimJob / validateSimResult / validateSimDocument）
        ├── sim/*.schema.json      仿真接口规范
        └── scripts/*.mjs          validate:sim（校验 CLI）/ list:skills（清单 CLI）
```

## 2. 数据流

1. **加载**：`loadSkillsFrom(root, signal)` 扫 `skills/` 下每个子目录 → 读 `SKILL.md` → `parseSkillMarkdown` → `{ name, description, invocation, metadata?, content }`。
2. **注册**：`apply(ctx)` 调 `ctx.skills.registerProvider(create)`；`list()` 返回候选（name/description/…，**不含 content**），`get({name})` 返回完整定义（含 content）。
3. **使用**：宿主把 SKILL.md 的 content 作为指令交给模型；模型按技能判据审查用户提供的 `.epro2/.epru`（用工具解析出的数据）。
4. **可选仿真**：技能按 `sim-job.schema.json` 产出 job → 你的适配器执行（LTspice / PSpice / PLECS / Simulink…）→ 产出 result → 校验 → 技能解析回填报告。

## 3. 两种集成方式

| 方式 | 说明 |
| :--- | :--- |
| A. 作为 DSH 插件（现状） | `dsh plugin --profile <p> add link:<path>`；宿主负责调度与工具调用 |
| B. 独立软件 | 只需 Node ≥ 20；直接 import 纯模块（无 DSH 依赖）：`loadSkillsFrom`（index.js）、`parseSkillMarkdown`（lib/frontmatter.mjs）、`validateSim*`（lib/sim-contract.mjs）。你需要自备：模型调用、会话管理、UI、工程文件解析工具 |

> 加载器只依赖 `node:fs` / `node:path` / `node:url`；没有第三方运行时依赖（`yaml` 是可选优先项）。

## 4. 扩展点

| 想做的事 | 改哪里 |
| :--- | :--- |
| 加技能 | `skills/<kebab-name>/SKILL.md`（frontmatter 必填 name + description） |
| 加接口字段 | `sim/*.schema.json` + `lib/sim-contract.mjs` + `test/sim-contract.test.mjs` |
| 加 CLI | `scripts/*.mjs` + `package.json` 的 `scripts` |
| 挂仿真执行器 | 读 job → `validateSimJob` → 调工具（限时/限点）→ 产出 result → `validateSimResult` |
| 改加载语义 | `index.js`（改完必须跑 `test/run-all.mjs`，含 robustness/safety 套件） |

## 5. 质量门（任何改动都跑）

```powershell
npm test                                              # 103 项
node --experimental-test-coverage test/run-all.mjs    # 覆盖率
npm run validate:sim -- sim/example-job.json sim/example-result.json
npm run list:skills
node <build-dsh-plugin>/scripts/audit-plugin.mjs <this-dir> --json   # 静态审计 80/80
```

## 6. 安全边界

- 插件**只读**：无网络、无子进程、无安装脚本、无凭据；
- 若你的软件要执行仿真：限时/限点（`limits` 是上限）、相对路径、失败必须带 warning、不得伪造 metrics；
- 技能中的所有数值结论都要求「有依据、可复核」，数据缺失一律进「需核实」。

## 7. 做软件的建议路线

1. **MVP**：读工程 → 选技能 → 把 SKILL.md + 提取的数据给模型 → 输出 P0/P1/P2 报告；
2. **工具层**：把 `.epro2/.epru` 解析成 JSON（参考 `eda-project-review` 的提取步骤），只把必要字段喂给模型；
3. **仿真**：接 `sim/` 契约 + 一个执行器（先做 LTspice）；
4. **UI / 批处理 / 报告模板**；
5. 仍可同时保持 DSH 插件形态分发。
