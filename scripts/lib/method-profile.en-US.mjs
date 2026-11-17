// 仅维护翻译，不复制评分、比例或角色 ID。
export const ENGLISH = {
  axes: [['automationLevel', 'Automation'], ['projectGenerality', 'Generality'], ['activationEase', 'Setup ease'], ['maintenanceEase', 'Maintenance ease'], ['outputLongevity', 'Output longevity']],
  consumers: { 'ai-first': 'AI-first', 'human-first': 'Human-first', 'human-and-ai': 'Human + AI' },
  authorities: { 'human-led': 'Human-led', hybrid: 'Joint decisions', 'ai-led-bounded': 'Bounded AI-led' },
  text: {
    language: 'en-US', heading: 'Method Profile', mode: 'Mirror mode', primary: 'Primary user', authority: 'Key decisions', effort: 'Maintenance effort', estimate: 'Est.', aiEffort: 'AI maintenance effort', humanEffort: 'Human maintenance effort', scope: 'Scope: ',
    footer: 'Scale 1–5 · Author estimates, not measured hours · Effort share is not value or decision authority'
  },
  title: 'AI Experience System',
  scenarios: { '跨领域方法': 'Cross-domain', '个人': 'Individual', '多项目': 'Multi-project' },
  characteristics: { '文件化': 'File-based', '持续积累': 'Continuous accumulation', '跨项目复用': 'Cross-project reuse' },
  rationale: {
    automationLevel: 'AI handles most routine retrieval, application, and incremental capture; people still initiate and review merging and distribution.',
    projectGenerality: 'The method works across domains. Current examples mainly come from engineering, and not every short-lived task warrants adopting it.',
    activationEase: 'A small amount of file copying and rule setup gets it running; existing projects also need an initial experience capture.',
    maintenanceEase: 'Incremental experience needs periodic review and merging, followed by updates to project mirrors.',
    outputLongevity: 'Verified experience can accumulate over time, remain versioned, and be reused across projects.'
  },
  maintenanceScope: 'Estimated for a typical individual working across multiple projects, including routine experience maintenance and periodic merging and distribution, but excluding the initial system design. Actual effort varies by project and agent behavior.',
  disclaimer: 'The author’s assessment and estimated maintenance split describe the current project mirror mode. They are not measured working hours, shares of value, or decision authority. No overall score is calculated.'
};

export function localizeProfile(profile) {
  const translate = (values, dictionary) => values.map(value => {
    if (!Object.hasOwn(dictionary, value)) throw new Error(`缺少英文画像标签翻译：${value}`);
    return dictionary[value];
  });
  return {
    ...profile, title: ENGLISH.title,
    applicableScenarios: translate(profile.applicableScenarios, ENGLISH.scenarios),
    systemCharacteristics: translate(profile.systemCharacteristics, ENGLISH.characteristics),
    rationale: ENGLISH.rationale, maintenanceScope: ENGLISH.maintenanceScope, disclaimer: ENGLISH.disclaimer
  };
}
