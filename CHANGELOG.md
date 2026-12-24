# Changelog

## 1.2.0（2026-12-25）

### 新增技能

- `hf-rf-review` —— 射频/微波：叠层与阻抗、走线几何、匹配/天线/EMC、§11 性能分析（链路预算、NF/增益/IP3、S 参数、损耗、测量）。
- `hs-si-review` —— 高速数字 SI/PI：等长、串扰、回流、端接/AC 耦合、过孔 stub、PDN 目标阻抗、眼图/抖动预算。
- `hv-surge-review` —— 高压安规与浪涌：爬电/间隙、隔离屏障、GDT>MOV>TVS 协调、ESD/EFT、SPICE 仿真判据。
- `smps-review` —— 开关电源：拓扑计算、应力/损耗、环路、保护、布局、仿真台、SST/MFT。

### 新增

- 仿真接口预留：`docs/SIM-INTERFACE.md`、`sim/*.schema.json`、`lib/sim-contract.mjs`（`validateSimJob` / `validateSimResult` / `validateSimDocument`）、示例载荷、`scripts/validate-sim.mjs` CLI、`npm run validate:sim`。
- 能力评测：`docs/EVAL.md` 五个用例 + 实测记录（19/19 预设缺陷识别）。
- `docs/COMPATIBILITY.md` 兼容矩阵（0.2.1-rc.3 / 0.1.5-rc.3 运行时实测）。
- `docs/ARCHITECTURE.md` 组件/数据流/集成指南；`scripts/list-skills.mjs` 技能清单 CLI（`npm run list:skills`）。
- 测试增至 100+ 项（含接口契约、示例载荷、降级用例）。

### 变更

- `eda-project-review`：§15 板型/层数通用化、§11 性能分析等。
- `index.js`：缺 SKILL.md 目录容错（ENOENT skip）、缺 `skills.registerProvider` 时惰性降级、fail-fast 注释。
- 文档：PROJECT / TESTING / MARKETPLACE / PROJECT 数字同步；SPDX 标识；NOTICE。

## 1.1.0

- `eda-project-review` 增加 §15「板型与层数通用化」。
- 兼容性降级：宿主缺 `skills.registerProvider` 时不抛错；`yaml` 缺失走内置解析器。
- 新增 `docs/COMPATIBILITY.md`、`docs/TESTING.md`。
- 全部源文件加 SPDX 头；`LICENSE` 还原为官方文本，版权移入 `NOTICE`。

## 1.0.0

- 首个发布：`eda-project-review` 技能（`.epro2/.epru` 解析与审查）。
- DSH Skill Bundle：`index.js` + `cordis.patch.yml` + `package.json`（`dsh.bundle.patch`）。
- 79 项测试、差分精度 300 例 0.00% 误差、静态审计 80/80。
