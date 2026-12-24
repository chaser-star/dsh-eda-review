# dsh-eda-review v1.2.0 — Release Notes

发布日期：2026-12-25 ｜ 许可证：Apache-2.0

## 亮点

### 4 个新技能（共 5 个）

| 技能 | 内容 |
| :--- | :--- |
| `hf-rf-review` | 射频/微波：阻抗与叠层、走线几何、匹配/天线/EMC，§11 性能分析（链路预算、NF/增益/IP3、S 参数、损耗、测量） |
| `hs-si-review` | 高速数字 SI/PI：等长/偏斜、串扰、回流、端接/AC 耦合、过孔 stub、PDN 目标阻抗、眼图/抖动预算 |
| `hv-surge-review` | 高压安规与浪涌：爬电/间隙、隔离屏障、GDT>MOV>TVS 协调、ESD/EFT、SPICE 仿真判据 |
| `smps-review` | 开关电源：拓扑计算、器件应力/损耗、环路补偿、保护、热回路、仿真台、SST/MFT |

### 仿真接口（预留）

- `docs/SIM-INTERFACE.md` + `sim/sim-job.schema.json` / `sim-result.schema.json`
- `lib/sim-contract.mjs`：`validateSimJob` / `validateSimResult` / `validateSimDocument`（纯函数、fail-closed）
- 示例载荷 `sim/example-job.json` / `example-result.json`
- CLI：`npm run validate:sim`（校验 job/result）

### 能力评测

- `docs/EVAL.md`：5 个用例（RF / SI / HV / SMPS / 防幻觉），独立评测 19/19 预设缺陷识别
- 实测记录已写入文档

### 文档

`docs/ARCHITECTURE.md`（集成指南）、`COMPATIBILITY.md`、`TESTING.md`、`MARKETPLACE.md`、`PROJECT.md`、`CHANGELOG.md`

### CLI

- `npm run validate:sim -- <file.json>`
- `npm run list:skills`

## 兼容性

- DSH `0.2.1-rc.3`：运行时实测通过
- DSH `0.1.5-rc.3`：运行时实测通过（旧 CLI，Node 24）
- `0.1.2` / `0.1.0` / `0.0.1`：包级检查（扩展点与 provider 字段一致）
- 宿主缺 `skills.registerProvider` → 惰性降级 + warning；缺 `yaml` → 内置解析器

## 质量

- 103 项测试 / 102 通过 / 0 失败 / 1 跳过（yaml 交叉对比）
- 覆盖率 97.18% 行 / 89.97% 分支 / 100% 函数
- 官方静态审计 80/80，0 硬阻断

## 安装 / 升级

```powershell
dsh plugin --profile <name> add github:chaser-star/dsh-eda-review
# 或本地 link
dsh plugin --profile <name> add "link:D:/plugin/dsh-eda-review-plugin"
```

安装后重启 DSH，技能列表会出现 5 个技能。

## 完整变更

见 [CHANGELOG.md](../CHANGELOG.md)。
