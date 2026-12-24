# dsh-eda-review v1.2.0

**发布日期：** 2026-12-25　｜　**许可证：** Apache-2.0　｜　**仓库：** <https://github.com/chaser-star/dsh-eda-review>

## 概述

dsh-eda-review 是面向嘉立创EDA专业版（EasyEDA Pro）工程文件（`.epro2` / `.epru`）的 DSH 技能包（Skill Bundle）。v1.2.0 在通用工程审查能力之外，新增四项专项审查技能，并引入面向外部仿真工具的接口契约与校验实现。

## 新增技能

| 技能 | 能力概述 |
| :--- | :--- |
| `hf-rf-review` | 射频/微波电路审查：叠层与阻抗、走线几何、匹配网络、天线净空、EMC；含 RF 性能分析（链路预算、级联 NF/增益/IP3、S 参数判读、传输线损耗、测量判定）。 |
| `hs-si-review` | 高速数字信号完整性（SI）与电源完整性（PI）：拓扑与等长、串扰与回流、端接与 AC 耦合、过孔 stub 与背钻、PDN 目标阻抗、眼图/抖动预算。 |
| `hv-surge-review` | 高压安规与浪涌/瞬态防护：爬电距离与电气间隙、隔离屏障、TVS/MOV/GDT 选型与协调、ESD/EFT、SPICE 仿真判据。 |
| `smps-review` | 开关电源设计与仿真：拓扑计算、器件应力与损耗、环路补偿、保护、热回路布局、SPICE/PLECS 仿真台；覆盖 SST/MFT。 |

## 新增：仿真接口（预留）

- 契约文档：`docs/SIM-INTERFACE.md`
- JSON Schema：`sim/sim-job.schema.json`、`sim/sim-result.schema.json`
- 校验模块：`lib/sim-contract.mjs`（`validateSimJob`、`validateSimResult`、`validateSimDocument`）
- 示例载荷：`sim/example-job.json`、`sim/example-result.json`
- 命令行：`npm run validate:sim -- <file.json>`、`npm run list:skills`

说明：该接口为后续集成外部仿真器（LTspice / PSpice / PLECS / Simulink 等）预留；当前版本仅包含契约与校验器，不含执行器。

## 兼容性

- DSH 0.2.1-rc.3：运行时实测通过（一次性 Profile 安装、`--dump-config`、运行时列出 5 个技能）
- DSH 0.1.5-rc.3：运行时实测通过（旧版 CLI，Node 24；5 个技能全部加载）
- DSH 0.1.2-rc.1 / 0.1.0-rc.2 / 0.0.1-rc.5：包级检查通过（扩展点与 provider 字段一致）
- 宿主缺少 `skills.registerProvider` 时插件保持惰性并输出 warning，不阻断启动
- `yaml` 依赖缺失时自动使用内置解析器

## 验证

- 测试：103 项，102 通过，0 失败，1 跳过（yaml 交叉对比）
- 覆盖率：行 97.18%，分支 89.97%，函数 100%
- 静态审计：80/80，无硬阻断
- 能力评测：5 个用例，19/19 预设缺陷识别

## 升级说明

```powershell
dsh plugin --profile <name> add github:chaser-star/dsh-eda-review
```

本地开发亦可使用 `link:` 方式安装。安装或升级后请重启 DSH。

- 破坏性变更（Breaking changes）：无
- 需要手工修改的配置：无

## 相关链接

- 完整变更记录：<https://github.com/chaser-star/dsh-eda-review/blob/main/CHANGELOG.md>
- 架构与集成指南：<https://github.com/chaser-star/dsh-eda-review/blob/main/docs/ARCHITECTURE.md>
- 兼容性矩阵：<https://github.com/chaser-star/dsh-eda-review/blob/main/docs/COMPATIBILITY.md>
