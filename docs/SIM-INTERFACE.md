# SIM-INTERFACE — 仿真软件接口（预留契约）

## 状态

- **校验器已实现**：`lib/sim-contract.mjs`（纯函数、无 I/O），导出 `validateSimJob()` / `validateSimResult()`；
  包入口 `./sim-contract`（`import { validateSimJob } from 'dsh-eda-review/sim-contract'`），或直接引用 `lib/sim-contract.mjs`；
- **执行器未实现**：本文件只定义数据结构与安全边界；技能需要实际仿真时按契约产出 job，交由宿主/适配器执行；
- 覆盖测试：`test/sim-contract.test.mjs`（已并入 `node test/run-all.mjs`）。

## 角色分工

```
Skill（生成 job）──► 宿主/适配器（校验并执行）──► sim-result.json ──► Skill 解析 ──► 报告
```

## Job 契约（`sim/sim-job.schema.json`）

| 字段 | 说明 |
| :--- | :--- |
| `schemaVersion` | 固定 `1` |
| `jobId` | `[A-Za-z0-9._-]{1,64}` |
| `skill` | 发起技能枚举（五个技能之一） |
| `analysis` | `tran/ac/dc/param/sweep/loop/thermal/emc` |
| `netlist` | `format`（spice/plecs/simulink/native）、`entry`、`includes[]` |
| `tools` | `name` / `version`（可选） |
| `parameters` | 任意键值，由技能定义 |
| `probes` | 需要观测的节点/信号 |
| `limits` | `maxTimeMs` ≤ 600000、`maxPoints` ≤ 1e6 |
| `expectedOutputs` | 期望产出的指标名 |

规则：

- `entry` / `includes` **只允许相对路径**，避免把绝对路径与用户目录带出；
- 不联网、不自动安装工具；目标工具必须已存在于本机；
- 分析类型与技能对应：`hf-rf`→ac/tran，`hs-si`→loop/tran，`hv-surge`→tran，`smps`→loop/tran/thermal；
- 超过 limits 的 job 必须被**拒绝**（fail closed），不得静默截断。

## Result 契约（`sim/sim-result.schema.json`）

| 字段 | 说明 |
| :--- | :--- |
| `status` | `ok / failed / timeout / rejected` |
| `tool` | 实际执行的工具与版本 |
| `metrics` | 标量结果（数字/字符串/布尔） |
| `waveforms[]` | `name`、`unit`、`points[[x,y],…]` 或 `path` |
| `warnings[]` | 需要人类注意的提示 |
| `artifacts[]` | 产物路径（相对） |

规则：

- 结果只含数值与短字符串，不嵌入任意文件内容；
- 波形点数上限 1e5；超出应截断并给 warning；
- `failed/timeout` 必须给出 `warnings`，**不得伪造 metrics**。

## 兼容策略

- `schemaVersion` 固定为 1，未知字段忽略（向前兼容）；
- 新增分析类型或工具：只扩枚举（minor 变更），不破坏旧 job；
- 技能只依赖契约，不绑定具体仿真器（LTspice / PSpice / PLECS / Simulink / SST 专用工具均可）。

## 为什么预留而不实现

- 调用外部仿真器涉及进程、权限、超时与路径隔离，应由 DSH 宿主层统一治理；
- 技能本身保持只读（无网络、无子进程），不能因引入仿真而破坏安全边界。

## 后续落地路径

1. 宿主适配器：读 job → schema 校验 → 调工具 → 产出 result；
2. 技能侧：相关技能按本契约生成 job，并解析 result 回填报告；
3. 测试：schema 校验 + 假工具回放（不产生真实仿真依赖）。
