import { validateWorkspace } from "./core.mjs";

const evidenceSources = {
  "ev-01": "合成热模型验证笔记 · 第 2 节",
  "ev-02": "合成仪器数据处理笔记 · 质量检查",
  "ev-03": "合成实验交接记录 · 诊断决策树",
  "ev-04": "合成合作方技术简报 · 不确定性与后续工作",
};
const skills = {
  "Thermal modelling": "热建模", "Data validation": "数据验证", Reproducibility: "可复现性",
  Troubleshooting: "故障排查", "Lab handover": "实验交接", "Technical communication": "技术沟通",
};
const sources = {
  "src-01": "合成北辰招聘说明 · 岗位职责",
  "src-02": "合成北辰中试项目公告",
  "src-03": "",
  "src-04": "合成星原实验室资助摘要 · 工作包 2",
  "src-05": "合成星原实验室资助摘要 · 工作包 2",
};
const opportunities = {
  "op-thermal": {
    title: "热系统工程师", organization: "北辰材料",
    summary: "虚构岗位，负责建立和验证中试规模隔热系统的热模型。",
    requirements: {
      "req-01": "使用 Python 建立并验证热模型", "req-02": "改进中试产线的数据质量检查", "req-03": "主导结构化根因调查",
      "req-04": "操作工业真空炉", "req-05": "向外部客户沟通研究结果",
    },
    mappings: {
      "req-01": ["笔记同时记录了用 Python 开发模型和以测量数据验证模型的过程。", "虚构候选人确认由自己完成建模和验证。"],
      "req-02": ["仪器测量数据的检查方法可迁移到中试产线数据。现有材料尚无法证实量产经验。", "虚构候选人已核实实验室数据流程的应用范围。"],
      "req-03": ["实验交接记录体现了结构化诊断思路。需确认谁负责调查，以及测试排除了哪些原因。", ""],
      "req-04": ["候选人确认没有亲手操作真空炉。", "虚构候选人确认只操作过台式烘箱。"],
    },
  },
  "op-research": {
    title: "科研数据工程师", organization: "星原计量实验室",
    summary: "从共享测量数据平台的新资助项目推断出的机会，尚未确认招聘。",
    requirements: {
      "req-01": "为测量数据建立可复现的 Python 流程", "req-02": "向跨学科合作方解释不确定性", "req-03": "管理共享科研数据库",
    },
    mappings: {
      "req-01": ["流程笔记记录了可复现的 Python 仪器数据验证。", "虚构候选人确认由自己建立流程。"],
      "req-02": ["简报能支持不确定性沟通，所覆盖的受众为工程合作方。", "虚构候选人已核实简报的受众和范围。"],
    },
  },
};

function reverseSource(entry, fields, source) {
  const original = Object.fromEntries(fields.map(field => [field, entry[field]]));
  const { review, ...localized } = entry.translations["zh-CN"];
  return { ...entry, ...localized, source, language: "zh-CN", translations: { en: { ...original, review } } };
}

export function localizeSyntheticCase(workspace, language) {
  if (workspace.mode !== "synthetic") throw new Error("Only synthetic cases may be localized with this fixture.");
  if (language === "en") return workspace;
  if (language !== "zh-CN") throw new Error("Unsupported synthetic source language.");
  const data = structuredClone(workspace);
  data.preferences.sourceLanguage = "zh-CN";
  data.profile = { name: "陈玛雅", summary: "虚构的计算材料学博士研究人员，正在探索向应用工程转型。" };
  data.evidence = data.evidence.map(item => ({
    ...reverseSource(item, ["title", "claim"], evidenceSources[item.id]),
    skills: item.skills.map(skill => skills[skill] ?? skill),
  }));
  for (const op of data.opportunities) {
    const localized = opportunities[op.id];
    Object.assign(op, {
      title: localized.title, organization: localized.organization, summary: localized.summary, language: "zh-CN",
      research: op.research.map(note => reverseSource(note, ["assertion"], sources[note.id])),
    });
    for (const requirement of op.requirements) requirement.text = localized.requirements[requirement.id];
    for (const mapping of op.mappings) [mapping.rationale, mapping.confirmation] = localized.mappings[mapping.requirementId];
  }
  const feedback = data.opportunities.find(op => op.id === "op-thermal").feedback.find(item => item.id === "fb-01");
  Object.assign(feedback, {
    observation: "诊断决策树可能体现根因分析能力，需确认个人贡献。", nextStep: "核实哪些分支由玛雅亲自设计和测试。",
  });
  return validateWorkspace(data);
}
