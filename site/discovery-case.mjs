import { emptyWorkspace, newOpportunity } from "./core.mjs";
import { reviewDiscoveryCase } from "./discovery.mjs";
import { emptyTrust } from "./trust.mjs";

// Fictional candidate, vacancies, sources and assumptions created for the public case.
const b = (en, zh) => ({ en, "zh-CN": zh });
const capabilities = {
  model: [b("Computational modelling", "计算建模"), b("Built a thermal model and checked its predictions against a separate set of simulated measurements.", "建立热传导模型，并用一组独立的模拟测量数据检查预测结果。")],
  automation: [b("Workflow automation", "工作流自动化"), b("Built a Python pipeline that checks input schemas, batches model runs and records failures.", "用 Python 建立检查输入结构、批量运行模型并记录失败的流程。")],
  ai: [b("AI-assisted development", "AI 辅助开发"), b("Used a coding assistant to propose a refactor, reviewed the diff and checked output parity before merging.", "用编码助手提出重构方案，逐项审查变更并在合并前检查输出一致性。")],
  ml: [b("Applied machine learning", "应用机器学习"), b("Compared a regression baseline with a learned surrogate on held-out simulation configurations.", "在预留的仿真配置上比较回归基线与机器学习代理模型。")],
  communication: [b("Technical communication", "技术沟通"), b("Wrote a handover that explained model assumptions and failure modes to experimental collaborators.", "编写交接说明，向实验团队解释模型假设及失效情形。")],
};
const onlyNotebook = b("The record covers reproducible research code; service-level delivery and ongoing support are untested.", "现有记录覆盖可复现科研代码。服务级交付和持续维护尚未验证。");
const testRequirement = b("Maintain automated regression tests for core Python workflows.", "为核心 Python 流程维护自动化回归测试。");
const testReason = b("The sample shows manual output checks. It contains no reviewed automated regression suite.", "现有样本包含人工输出对照，尚无经审阅的自动化回归测试。");
const testNext = b("Build a small regression suite with a failing example, CI run and a documented tolerance.", "建立小型回归测试套件，提供失败示例、CI 运行记录及文档中的误差容限。");
const notes = {
  noDomain: b("The evidence comes from scientific research and carries no claim of financial domain experience.", "证据来自科研，未支持已有金融领域经验的声明。"),
  ask: b("Ask what ownership, review and production responsibilities this team expects.", "向团队核实岗位对个人负责范围、审查和生产环境职责的要求。"),
  source: b("Fictional employer job description", "虚构雇主岗位说明"),
};
const row = (kind, capability, text, reason, limits, next, investment = false) =>
  ({ kind, capability, text, reason, limits, next, investment });
const testing = row("missing", "", testRequirement, testReason, onlyNotebook, testNext, true);
const industries = [
  {
    id: "thermal", title: b("Thermal simulation engineer", "热仿真工程师"), sector: b("Industrial engineering", "工业工程"),
    disciplines: ["materials"], level: b("Early-career engineer", "初级工程师"),
    rows: [
      row("direct", "model", b("Build and validate thermal transport models.", "构建并验证热传输模型。"),
        b("The evidence covers thermal modelling and an independent validation check.", "证据覆盖热建模及独立验证检查。"),
        b("The comparison used simulated measurements. Plant validation is unverified.", "对照使用模拟测量值，尚无工厂环境验证。"), notes.ask),
      row("transferable", "communication", b("Explain model assumptions to manufacturing partners.", "向制造合作团队解释模型假设。"),
        b("The research handover explains the same kind of assumptions to a different audience.", "科研交接已说明同类假设，受众与制造团队不同。"),
        b("The documented audience was an experimental team.", "已记录的受众是实验团队。"), notes.ask),
      testing,
    ],
    gate: ["met", b("Provide a reproducible technical sample for initial review.", "提供一份可复现的技术样本供初步审阅。"),
      b("The fictional candidate has the modelling notebook and can share the synthetic sample.", "合成候选人已有建模笔记本，可分享演示样本。")],
    scenario: { base: 43000, bonus: 2000, living: 23000, training: 400, hours: 38 },
    trajectory: b("Model validation and test practice could support R&D tooling and scientific software work.", "模型验证及测试经验可作为探索研发工具和科学软件工作的基础。"),
    positioning: b("Lead with model validation, then show how the handover made assumptions usable by collaborators.", "先写模型验证，再说明交接材料如何让合作方使用这些假设。"),
    business: b("More reliable simulation can reduce rework before prototype trials.", "更可靠的仿真可减少样机试验前的返工。"),
  },
  {
    id: "strats", title: b("Desk-aligned strats associate", "交易台策略开发助理"), sector: b("Financial technology", "金融技术"),
    disciplines: ["finance"], level: b("Associate", "助理级"),
    rows: [
      row("transferable", "automation", b("Automate checks and failure handling for desk analytics.", "将交易台分析的检查和失败处理自动化。"),
        b("Input validation and logging transfer to analytical pipelines.", "输入验证和日志记录可迁移到分析流程。"), notes.noDomain,
        b("Ask for a sample desk workflow and map the checks to it.", "请对方介绍典型交易台流程，再对照哪些检查方法可迁移。")),
      row("transferable", "ai", b("Use AI-assisted development with reviewable changes.", "在改动可审查的前提下使用 AI 辅助开发。"),
        b("The refactor shows a reviewable workflow with output checks.", "重构记录说明候选人能审查变更并验证输出。"),
        b("Employer policy and obligations for production changes remain unknown.", "雇主的 AI 使用政策及生产变更职责尚未核实。"), notes.ask),
      row("gap", "", b("Explain how option sensitivities affect a structured payoff.", "解释期权敏感度如何影响结构化收益。"),
        b("The fictional candidate confirmed they have not studied options or worked with these payoffs.", "合成候选人已确认未学习过期权，也未处理过这类收益结构。"),
        b("Research modelling cannot establish derivatives knowledge.", "科研建模本身无法支持衍生品知识。"),
        b("Test comprehension on a simple payoff and seek independent review.", "用简单收益结构检验理解，并请具备领域知识的人审阅。")),
      testing,
    ],
    gate: ["unmet", b("This fictional team requires previous work supporting a live pricing desk.", "该虚构团队要求有支持实时定价交易台的经历。"),
      b("The fictional candidate confirmed they have never supported a live pricing desk.", "合成候选人确认没有支持过实时定价交易台。")],
    scenario: { base: 68000, bonus: 12000, living: 33000, training: 1400, hours: 49 },
    trajectory: b("Desk tooling could support later analytics or risk roles if the entry barrier can be addressed.", "如果后续满足准入要求，交易台工具经验可支持探索分析或风险岗位。"),
    positioning: b("Explain the validation and automation work in domain-neutral terms. Keep pricing-desk experience unclaimed.", "用中性的术语解释验证与自动化工作，保留定价交易台经验缺口。"),
    business: b("More reliable analytics checks can reduce manual review close to a trading decision.", "可靠的分析检查可减少交易决策附近的人工复核。"),
  },
  {
    id: "software", title: b("Scientific software engineer", "科学软件工程师"), sector: b("Research software", "科研软件"),
    disciplines: ["computing"], level: b("Early-career engineer", "初级工程师"),
    rows: [
      row("direct", "automation", b("Build reproducible Python workflows for model users.", "为模型使用者构建可复现的 Python 工作流。"),
        b("The batch pipeline shows the requested input checking and reproducible execution.", "批处理流程体现了岗位要求的输入检查和可复现运行。"), onlyNotebook,
        b("Walk through the pipeline with a new user and record installation friction.", "请一位新用户试跑流程，记录安装和上手障碍。")),
      row("latent", "communication", b("Translate user needs into design decisions for a shared library.", "将用户需求转化为共享库的设计决策。"),
        b("The handover suggests the candidate could clarify needs, pending a concrete example of a design change.", "交接材料提示候选人可能具备澄清需求的能力，但缺少依据需求改变设计的具体案例。"),
        b("Documentation does not establish that feedback changed an implementation.", "交接文档尚不能证明反馈实际改变了实现。"),
        b("Ask who raised an issue, what changed and who reviewed the change.", "追问问题由谁提出、代码如何调整、变更由谁审核。")),
      testing,
    ],
    gate: ["met", b("Provide a reproducible Python sample.", "提供一份可复现的 Python 样本。"),
      b("The fictional workflow notebook is available for the sample review.", "合成工作流笔记本可供样本审阅。")],
    scenario: { base: 51000, bonus: 3000, living: 26000, training: 600, hours: 40 },
    trajectory: b("Maintaining scientific libraries could build release and contributor skills usable in other platforms.", "维护科学软件库可积累发布和协作能力，支持后续探索其他技术平台。"),
    positioning: b("Lead with reproducibility and failure diagnostics. Add a reviewable test artifact when verified.", "先突出可复现性和故障诊断，测试成果经核实后再补充。"),
    business: b("Shared tools make it easier for research teams to reproduce each other’s work.", "共享工具可让研究团队更容易重复彼此的工作。"),
  },
  {
    id: "applied-ai", title: b("Applied AI engineer", "应用 AI 工程师"), sector: b("Applied AI", "应用 AI"),
    disciplines: ["computing"], level: b("Early-career engineer", "初级工程师"),
    rows: [
      row("transferable", "ml", b("Evaluate model behaviour on unseen customer cases.", "在未见过的客户用例上评估模型行为。"),
        b("Held-out comparison transfers as an evaluation method.", "预留样本对照可作为迁移的评估方法。"),
        b("The test data was scientific simulation. There were no customer workloads.", "数据来自科研仿真，未包含客户工作负载。"),
        b("Ask for a representative evaluation set and deployment constraints.", "核实典型评估集和部署约束。")),
      row("direct", "ai", b("Review AI-assisted code edits and check behaviour before merging.", "合并前审阅 AI 辅助代码变更并验证行为。"),
        b("The refactoring example documents the same code-review behaviour.", "重构案例记录了同样的代码审查行为。"), onlyNotebook, notes.ask),
      row("missing", "", b("Own monitoring of a deployed service.", "负责已部署服务的监控。"),
        b("The dossier contains no deployment or monitoring ownership evidence.", "档案中无服务部署或监控职责的证据。"),
        b("A research comparison does not cover uptime and incidents.", "研究对照无法覆盖可用率和事故处理。"),
        b("Check whether a project contains measurable service or monitoring work.", "核实已有项目是否包含可核查的服务运维或监控工作。")),
    ],
    gate: ["unknown", b("Confirm availability for the stated client support rota.", "确认能否参加岗位规定的客户支持轮班。"),
      b("The rota details are missing from the fictional brief.", "虚构岗位说明未提供具体轮班安排。")],
    scenario: { base: 56000, bonus: null, living: 29000, training: 1000, hours: null },
    trajectory: b("Evaluation design could transfer to ML quality or developer tooling after production experience.", "积累生产经验后，评估设计可支持探索机器学习质量或开发者工具岗位。"),
    positioning: b("Show the held-out comparison and review process. Confirm any operational claim separately.", "展示预留样本验证及审查流程，运维声明需独立核实。"),
    business: b("Evaluation can expose reliability risks before model changes reach customers.", "评估可在模型变更到达客户前暴露可靠性风险。"),
  },
];

export function discoveryCase(language) {
  const local = text => text[language];
  const workspace = emptyWorkspace("synthetic");
  workspace.profile = { name: local(b("Lin Wei", "林未")), summary: local(b(
    "A fictional computational materials PhD with experience in modelling and scientific Python.",
    "一位具有建模及科研 Python 经验的虚构计算材料博士。")) };
  workspace.evidence = Object.entries(capabilities).map(([key, [title, claim]]) => ({
    id: "ci-ev-" + key, title: local(title), claim: local(claim),
    source: local(b("Synthetic project dossier", "合成项目档案")) + " · " + key,
    skills: [local(title)], review: "verified", language, translations: {}, trust: emptyTrust(),
  }));
  const sourceDate = "2026-07-14";
  const roles = industries.map(entry => {
    const { id, title, sector, disciplines, level, rows, gate, scenario, trajectory, positioning, business } = entry;
    const source = local(notes.source) + " · CI-JD-" + id.toUpperCase();
    const op = newOpportunity("ci-" + id, { title: local(title), organization: local(sector), kind: "advertised", status: "researching",
      summary: local(business), language });
    const details = rows.map(({ kind, capability, text, reason, limits, next, investment }, index) => {
      const reqId = `ci-req-${index + 1}`;
      const verified = ["direct", "transferable", "gap"].includes(kind);
      op.requirements.push({ id: reqId, text: local(text), priority: investment ? "desirable" : "essential" });
      op.mappings.push({ requirementId: reqId, kind, evidenceIds: capability ? ["ci-ev-" + capability] : [], rationale: local(reason),
        review: verified ? "verified" : "pending", confirmation: verified ? local(b("Reviewed in the synthetic case.", "合成案例内已审查。")) : "" });
      return { id: reqId, original: text.en, limits: local(limits), next: local(next), investment, source: source + ` · §${index + 1}` };
    });
    workspace.opportunities.push(op);
    return {
      id: op.id, sector: local(sector), disciplines, details, observedOn: sourceDate, discoverySource: source,
      trajectory: local(trajectory), positioning: local(positioning),
      gate: { state: gate[0], requirement: local(gate[1]), basis: local(gate[2]), source: source + " · §E" },
      scenario: { sourceType: "scenario", market: local(b("Example UK city", "示例英国城市")), level: local(level), ...scenario, deductions: null },
      channel: {
        route: local(b("Employer’s careers portal", "雇主招聘门户")), referral: id === "software" ? "available" : "unconfirmed",
        source: source + " · §A",
        rule: id === "software" ? local(b("The fictional advert lists a referral option for first-time applicants.", "虚构公告列出了首次申请者可使用的内推渠道。")) :
          local(b("The advert confirms the portal. It does not explain whether referral changes the submission sequence.", "公告确认可用的门户，内推是否影响投递顺序仍待核实。")),
        next: id === "software" ? local(b("Verify the contact’s consent and the preferred sequence before using the listed route.", "使用该渠道前，先核实联系人是否同意，以及推荐的投递顺序。")) :
          local(b("Check for a separate referral route before choosing where to submit.", "选渠道前，向招聘方核实有无独立内推流程。")),
      },
    };
  });
  return reviewDiscoveryCase({ workspace, roles, field: "materials" });
}
