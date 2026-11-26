# 技术调研与架构决策

[English](../research-and-design.md) · 简体中文
## 同类工具与可复用组件

| 工具或标准 | 已覆盖能力 | 项目采用方式 |
| --- | --- | --- |
| [JobOps](https://github.com/DaKheera47/job-ops) | 自部署职位发现、定制 CV 和申请跟踪，项目许可含 Commons Clause | 作为端到端流程参照。MVP 采用官方来源的轻量检索方式，不引入聚合器或其代码 |
| [Job Application Tracker](https://github.com/waddington/job-application-tracker) | 本地文件、申请看板、招聘沟通和面试记录 | 复用阶段视图与可导出档案的交互思路。项目使用自己的证据关系和 JSON 合同 |
| [Reactive Resume](https://github.com/Reactive-Resume/Reactive-Resume) 与 [OpenResume](https://github.com/xitanggg/open-resume) | 简历排版、解析或导出。Reactive Resume 支持自部署和 JSON 导出，OpenResume 提供浏览器端简历体验 | 后续可用独立排版工具处理已经复核的材料。MVP 用 Markdown 输出并保留证据 ID |
| [JSON Resume](https://jsonresume.org/schema) | 标准化的教育、经历、技能、发表和项目字段 | 作为未来公开格式转换的合同。内部证据关系、审核和来源需要独立结构 |
| [Agent Skills](https://agentskills.io/specification) | 可跨宿主分发的带 YAML 元数据的 Markdown 技能目录 | 直接采用标准。在 Codex 使用项目级技能目录，并基于 Claude Code 文档评估格式兼容性 |
| [UKRI 项目记录](https://www.ukri.org/what-we-do/what-we-have-funded/)、[CORDIS](https://cordis.europa.eu/projects/en)、[EURAXESS](https://euraxess.ec.europa.eu/jobs/search) | 分别提供英国资助项目、欧盟项目和研究职业信息 | 在人工或 Agent 调研时直接使用来源。机构发文可支持项目事实，招聘状态需要相应的招聘证据 |

## 技术组成

```mermaid
flowchart LR
  Fixture[合成案例 JSON] --> Site[GitHub Pages 公开演示]
  Core[共享证据规则] --> Site
  Core --> App[本地浏览器工作台]
  App --> CLI[回环服务与 CLI]
  Agent[用户授权的智能体和技能] --> CLI
  CLI --> Data[仓库外的私人 JSON]
  App --> Draft[审阅用 Markdown 草稿]
```

1. **使用原生 HTML、CSS、ES 模块与 Node.js。** 静态站能在 GitHub Pages 子路径运行。Node 回环服务负责读写文件，使用同一个规则模块校验数据、计算覆盖和生成材料。没有前端打包器、数据库或模型 SDK。浏览器使用现代 ES 模块和原生弹窗。
2. **采用单个带版本号的 JSON 文件。** 人、编辑器和智能体都能检查同一记录，迁移只需复制文件。MVP 限单用户小档案、文件上限 4 MB。CLI 与 UI 使用同一更新函数、锁和修订号，便于拒绝过时写入并保护历史版本。若后续出现频繁并发或大规模查询，优先评估 SQLite 并保留导入导出。
3. **通过阶段交接编排智能体。** 发现和调查产出来源记录，画像和映射产出待审条目，人工确认后材料模块读取合格声明，反馈模块补充下一步。用户可以逐阶段指定授权输入、查看建议前后差异、决定是否写入。目前无后台多智能体调度器。只有出现需要可恢复编排的重复任务，才值得引入调度框架。
4. **把公开部署限制在允许名单。** 静态构建只上传演示资产、合成 JSON 和使用指南，拒绝包含额外文件的部署目录。私人 UI、文件接口和运行数据在该部署包之外。只有用户授权的本地服务才读取具体私人文件。
5. **国际化与分类独立。** 中英共享界面组件、规则和 ID，翻译词库、案例表述及市场格式分别管理。参见[国际化设计](i18n-and-usability.md)。

## Agent 兼容性

| 宿主 | 安装与预期 | 验证范围 |
| --- | --- | --- |
| Codex | 项目或私人工作区的 `.agents/skills/<name>/SKILL.md`，以 `$career-…` 调用 | 主目标，使用系统技能验证器检查包结构。真实自然语言任务需要逐案例复核。参见 [Codex Skills](https://developers.openai.com/codex/skills) |
| Claude Code | 复制完整目录到 `.claude/skills/`，以 `/career-…` 调用 | 已根据 [Claude Code 文档](https://code.claude.com/docs/en/skills) 核对发现路径，未运行跨宿主测试 |
| 其他兼容宿主 | 按宿主文档放置完整技能目录。外部调研需要用户授权的浏览工具，提交本地文件需要授权读取并运行 Node CLI | 格式层面可迁移。发现、权限和模型网络行为取决于宿主 |
