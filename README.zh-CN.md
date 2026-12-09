# Career Intelligence Lab

[English](README.md) · 简体中文

面向研究人员、工程师及其他高技能人才的开源职业研究工作台。把招聘要求、可核查的个人经历和岗位调查放在同一个决策流程里。公开演示采用合成案例，私人工作台由用户自行运行，Agent Skills 可以交给 Codex 等支持本地文件的智能体。

[体验公开演示](https://guanyuzooou.github.io/career-intelligence-lab/?lang=zh-CN)

## 运行

需要 Node.js 22 或更新版本。项目没有运行时依赖，无需安装包、注册账号或配置 API 密钥。

```text
npm start
```

打开终端打印的两个 URL。一个是公开站点的本地预览，另一个是合成工作台。合成工作台每次启动都会生成一份独立的临时 JSON，终端会打印文件路径。

从公开首页打开「体验跨行业案例」，可选取有证据的能力，在四个合成岗位中比较搜索策略，查看证据与准入，最后形成行动方案。原有工作台预览继续展示线索、任务冲突和提交规则。打开本地「申请进度」可调整两项时间冲突的合成行动，再打开「热系统工程师」查看机会历史、证据匹配或申请规则。

顶部可切换 **English / 简体中文**，选择在站点和指南之间保留。工作台「设置」独立控制默认来源语言、分析报告语言、申请材料语言和目标市场。练习中文经历生成英文草稿时，运行 `npm start -- --source-language zh-CN`，打开「热系统工程师」的材料页，选择英文材料。反向练习可用默认英文档案生成中文版本。个人档案中的新译文需对照原文核实后方可用于生成草稿。

在「证据库」展开「事实、措辞与披露」可记录统计口径、锁定事实、纠正数据和审核措辞。进入「申请材料」可选择受众、记录主动删减、比较版本及生成可分享副本。旧档案首次成功保存后写入第 5 版。需要回退时请保留旧版档案副本。

在「岗位调查」记录假设的支持来源与反证。在「岗位要求与证据匹配」从待核实要求发起能力访谈。在「候选人侧匹配」记录自己设定的偏好和硬性条件，区分不满足与待核实。

在机会的「计划」中记录阶段、行动、沟通和推荐人同意。「申请材料」可关联渠道与版本，按实际分享文本检查长度和推荐人要求。「反馈」可记录复盘，把下次调整与反馈和材料版本关联起来。没有测量的数据保留为未知。

## 建立自己的档案

先创建一个位于公开仓库之外的目录。如果不需要云端同步，也把它放在 Dropbox、OneDrive 等同步目录之外。以下为 Windows PowerShell 示例。

```powershell
$careerFolder = Join-Path ([Environment]::GetFolderPath("LocalApplicationData")) "CareerIntelligenceLab"
New-Item -ItemType Directory -Force -Path $careerFolder
$careerFile = Join-Path $careerFolder "career.json"
node tools/career.mjs init --data "$careerFile"
node tools/career.mjs serve --data "$careerFile"
```

macOS 或 Linux 可以在不参与同步的目录中创建文件，例如 `mkdir -p "$HOME/career-private"` 后使用 `node tools/career.mjs init --data "$HOME/career-private/career.json"`，再用同一路径执行 `serve`。已有档案直接执行 `serve`。两个命令支持 `--help` 查看入口，`serve` 可以通过 `--port 4180` 避开被占用的端口。

本地应用通过回环接口运行。资料保存在 UTF-8 JSON 文件中，站点和工作台均无遥测或模型调用。把本地内容交给云端智能体时，其提供商可能处理智能体读到的文本或文件。公开仓库、备份、同步和模型处理的边界见下方数据合同。

## Agent Skills

从项目目录打开 Codex 即可发现仓库中的技能。在私人工作目录使用时，把 `.agents/skills/` 下的完整技能目录复制到私人目录自己的 `.agents/skills/`，再从该目录打开 Codex。Claude Code 可尝试将这些目录放在 `.claude/skills/`，并以斜杠命令调用。使用 Codex 时，用下列命令和你授权的数据文件、产品 CLI 路径启动单次任务。

| 技能 | 示例任务 |
| --- | --- |
| [`$career-research`](.agents/skills/career-research/SKILL.md) | 核实公开招聘或研究项目线索，记录日期、来源及尚未确认的信息 |
| [`$career-evidence`](.agents/skills/career-evidence/SKILL.md) | 逐项审核 JD，识别可迁移与潜在匹配，向候选人提出验证问题 |
| [`$career-application`](.agents/skills/career-application/SKILL.md) | 基于已确认的证据生成草稿版本，记录反馈并调整下一步 |
| [`$career-strategy`](.agents/skills/career-strategy/SKILL.md) | 比较职业优先级、安排并行机会并记录申请复盘 |

可将 `npm start` 打印的合成文件路径交给 Codex，并用这条提示试用，只需替换路径。

> $career-evidence 读取授权的合成档案「路径」。审核 Thermal Systems Engineer 的五条要求，逐项列出匹配类型、证据编号及待核实问题。请先展示建议，不修改档案。

## 技术文档

- [产品需求、验收标准和路线图](docs/zh-CN/product.md)
- [技术调研与架构决策](docs/zh-CN/research-and-design.md)
- [工作台数据、Agent 文件交接和隐私边界](docs/zh-CN/workspace.md)
- [国际化与自愿可用性研究](docs/zh-CN/i18n-and-usability.md)
- [测试矩阵与发布流程](docs/zh-CN/validation-and-release.md)
- [第一阶段中文审查指南](docs/zh-CN/phase-1.md)
- [第二阶段中文审查指南](docs/zh-CN/phase-2.md)
- [第三阶段中文验收说明](docs/zh-CN/phase-3.md)
- [跨行业探索与公开案例](docs/zh-CN/cross-industry-discovery.md)及[前瞻性研究协议](docs/evaluation/cross-industry-protocol.md)
- [证据回归用例](docs/evaluation/evidence-regression-cases.md)及[工作流测量定义](docs/evaluation/application-workflow-cases.md)

运行 `npm test` 执行自动化测试。运行 `npm run build` 将公开内容写入 `dist/`。配置 GitHub Pages 后，仓库内的 Actions 工作流会为 `main` 构建和部署公开站点。

代码与项目文档采用 [MIT 许可](LICENSE)。
