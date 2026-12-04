# 工作台数据与 Agent 交接

[English](../workspace.md) · 简体中文
## 数据合同 v5

以 [合成档案](../../site/case.json) 为可运行示例，[规则模块](../../site/core.mjs) 为验证实现。记录使用稳定的小写 ID，映射通过机会内的 `requirementId` 和全局证据 ID 连接。日期为 ISO 日历日期 `YYYY-MM-DD`。文档路径、URL、页码或经过授权的来源摘录可作定位符。

| 字段 | 内容 |
| --- | --- |
| `schemaVersion`、`mode` | 目前版本为 5。模式在建立文件时选定，`private` 或 `synthetic` |
| `priorities[]` | 工作台共用的用户优先事项，含 `id`、标题 `title`、满足条件 `threshold`、重要程度 `level` |
| `preferences` | `sourceLanguage`、`reportLanguage`、`documentLanguage`、`market` 分别保存来源默认、报告、材料和目标市场。输出语言为 `en` 或 `zh-CN`，来源也可以用 `und`。市场代码为 `uk`、`us`、`cn` |
| `profile` | 候选人显示名称 `name` 和方向 `summary` |
| `evidence[]` | `id`、`title`、`claim`、`source`、`skills[]`、`review`、`language`、`translations`、`trust`。声明记录可复核的个人行为和范围 |
| `opportunities[]` | `id`、`title`、`organization`、`kind`、`status`、`summary`（可放 JD 摘录）、`language`、`decision`、`operations`，以及下列内嵌记录 |
| `decision` | 岗位假设 `hypotheses[]`、能力访谈 `interviews[]`、候选人侧评估 `fit[]` |
| `requirements[]` | `id`、`text`、`priority`。推断线索上的要求也属推断 |
| `mappings[]` | `requirementId`、`kind`、`evidenceIds[]`、`rationale`、`review`、`confirmation`。未映射的需求视为 Evidence Missing |
| `research[]` | `id`、`area`、`assertion`、`source`、`observedOn`、`confidence`、`language`、`translations` |
| `materials[]` | `id`、`kind`、`version`、`createdOn`、`snapshot`。新快照保留标题、模式、候选人、声明原文、证据来源、内部审核事项以及输出语言、市场和岗位语言 |
| `feedback[]` | `id`、`channel`、`date`、`observation`、`nextStep` |

| 映射分类 | 使用条件 |
| --- | --- |
| `direct` | 证据支持同一能力和目标情境 |
| `transferable` | 有可转用的行为证据。说明跨情境依据和范围限制 |
| `latent` | 从真实来源推断潜在能力。必须经过候选人核实才能进入草稿 |
| `gap` | 候选人已真实确认缺口，需要确认文本，清空证据链接 |
| `missing` | 当前未提供足够证据，保持 `pending`，清空证据链接 |

经候选人确认的映射采用 `review: "verified"`，确认字段应记录用户确认的贡献与范围。证据也要独立确认。修改证据标题、声明、来源或 JD 要求文本会重开审核。改变已确认缺口对应的要求后，该项回到缺乏证据。历史材料版本以生成当时的证据为准。

译文以目标语言为键。证据译文含 `title`、`claim`、`review`，调查笔记译文含 `assertion`、`review`。先标记来源语言，再录入译文。改写已存的译文或原文会重置关联译文的复核。跨语言生成时，映射、证据、所用译文均需核实。

v1–v4 读取时在内存中迁移，首次成功保存才写 v5。v1/v2 的证据默认仅限私用，修订号从 1 起，历史为空。v3 的证据历史及 v4 的决策记录均保留。旧档案的历史阶段、行动与复盘初始为空。旧材料快照原样保留。用当前 v5 提交修改，回退旧版请使用首次保存前的副本。

`trust` 包含 `disclosure`、`factVersion`、`lockedOn`、`quantities`、`corrections` 和 `wordings`。记录数值时保留十进制原值、单位、统计范围、来源、核实方法、限制及批准措辞。锁定后使用带理由的纠正，工作台保存前后值并重开关联复核。批准和驳回措辞均可追溯，批准只适用于核实时的事实修订。扩大披露范围须先核实并保存证据。

材料快照记录受众、主动删减原因及引用的事实修订。可比较本地版本，也可用 `review-material` 审核带证据 ID 的外部 JSON 草稿。分享稿以当前披露规则和证据审核为准，内部来源和备注不会进入分享副本。公开副本也省略候选人、岗位和雇主元数据。已导出的文件需由用户管理。字段与 CLI 示例见[英文工作台合同](../workspace.md)。

岗位假设分别关联支持与反对的原始调查笔记。研判状态须保留复核日期、理由及相应的有来源笔记。访谈答案可分次填写，暂存证据默认为私用和待核实，单次保存不能同时将它变成已验证映射。候选人侧优先事项在各机会共享阈值，按具体岗位分别记录满足、不满足或未知。已确认判断在阈值或关联来源变化后回到未知。内部报告可用 `inspect-opportunity --data ... --opportunity ...` 查看。[第二阶段审查指南](phase-2.md)

`operations` 为每条机会增加 `history[]`（带日期和来源的阶段历史）、`actions[]`（行动）、`contacts[]`（私人沟通和同意）、`protocols[]`（对应材料类型的申请规则）、`assets[]`（渠道和版本关联）、`retrospectives[]`（复盘）。字段见[英文数据合同](../workspace.md#opportunity-operations)。

线索转换沿用同一个机会 ID。行动只有日期、开始时间和工时齐备才参与冲突检查。记录推荐人同意或拒绝时须注明来源，同一代称以最近一次记录为准。规则只对该岗位指定材料类型的申请副本生效，对实际输出执行计数。公开资产须链接公开受众版本。复盘中 `null` 表示未知，`0` 表示实测零。

`plan --data PATH` 可只读列出待办和冲突。`check-protocol --data PATH --opportunity ID --material ID` 只返回检查结果。`export-material --share` 重新审查证据及申请规则后输出所配置的格式。[第三阶段验收说明](phase-3.md)

## 用智能体安全更新

1. 在用户授权的私人文件目录工作，使用产品 CLI 的绝对路径。读取修订号，再读 JSON。修订号与初始文件内容配对，便于检测其它编辑。
2. 根据用户的授权在同一个私人目录写新提案。提供稳定 ID、最小改动和关键来源。保留原有材料及版本顺序。若要生成材料，调用 `createMaterial` 并把生成的记录附在 `materials[]`，草稿可用 `renderMaterial` 输出。新增材料应基于已保存的审核结果，审核与生成可以分两次提交。
3. 验证提案后展示差异。授权写入时，用预期修订号执行 `apply`。发生冲突时重新读取原档并重新整合所需修改。

```text
node tools/career.mjs revision --data "/private/career.json"
node tools/career.mjs validate --data "/private/proposal.json"
node tools/career.mjs apply --data "/private/career.json" --from "/private/proposal.json" --expect <revision>
```

工作台使用同一套更新校验。写入在同一目录先完成临时文件，再替换主文件。若写进程崩溃留下 `career.json.lock-workspace`，确认所有该档案的写进程都退出后可移除该锁，再重试。平时更新优先走工作台或 CLI，直接用编辑器保存活动档案会绕过审核重置和版本保护。要备份或迁移，可以在写入完成后复制完整 JSON 并用 `validate` 校验副本。

部分托管的 Windows 沙箱会限制回环请求或文件原子替换。遇到此类限制时，可以在普通本机终端运行工作台，并保留智能体的私人提案以供审核。

## 隐私边界

私人档案、证据文档、提案及导出的草稿均放在公开项目之外。工作台仅绑定 `127.0.0.1`，设计给可信单用户电脑，本地有进程权限的其他软件仍可访问本机文件或回环服务。数据以明文存放，可由系统磁盘加密和受控备份保护。

公开演示和本地工作台均没有生产遥测、远程字体、模型请求或第三方脚本。智能体宿主可能将提供的文件内容用于云端推理，具体由所用宿主、模型和设置决定。默认只让智能体看到完成任务所需的授权片段或目录。真实申请策略、私人交流和未结束的调查始终留在私人工作区。
