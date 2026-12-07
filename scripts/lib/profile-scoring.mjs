// 从已确认的公共量表提炼；不包含旧方案中的实例预估分数。
export const SCORING = {
  'zh-CN': [
    ['自动化程度', '完成初始化后，方法论的日常运行过程可以由 AI、CLI 或系统自动闭环完成的程度。', '不包含首次设计；自动化高不等于 AI 拥有关键决策权，也不等于无需运维。', ['主要依赖人工执行，AI 只提供辅助', '多数步骤由人执行，AI 参与部分环节', '人与 AI 共同完成，存在固定人工节点', '大部分过程由 AI 自动完成，人只在少数节点介入', '除初始化或异常情况外，日常过程基本由 AI 自闭环完成']],
    ['项目通用性', '方法论可以适用的项目类型和工作场景范围。', '描述适用范围，不评价方法论价值；专业方法论的通用性低不代表它不好。', ['仅适用于单一、明确场景', '适用于一个较窄的专业领域', '适用于一个完整领域，例如软件开发', '适用于多个领域和多数知识型项目', '几乎适用于所有人与 AI 协作的项目']],
    ['启用轻量度', '从决定采用，到完成安装、初始化、配置、接入项目并开始正常运行的轻量程度。', '不只评价安装步骤，也包括初始化、配置和项目适配。', ['需要大量学习、设计、配置和项目改造', '需要较多人工准备与定制', '需要标准配置和一定项目适配', '少量配置即可运行', '安装或初始化后即可直接使用']],
    ['运维轻量度', '方法论进入稳定运行后，持续维护所需人工投入的轻量程度。', '与自动化程度分开看：日常执行可以高度自动化，但长期保持体系有效仍可能需要合并、分发和人工确认。', ['需要高频、持续、重度人工维护', '需要较频繁人工维护', '需要定期人工参与', '只需低频维护或少量确认', '除异常情况外，几乎无需人工运维']],
    ['成果作用域', '方法论形成的成果，能够持续服务的任务、项目或个人／组织范围。', '从单次任务、项目阶段、完整项目，扩展到多个项目，以及个人或组织的长期实践。不是方法论价值评分，也不衡量单个项目内的覆盖宽度。', ['主要服务单次任务', '主要服务某个项目阶段', '主要服务一个完整项目生命周期', '可以跨多个项目长期使用', '可以持续积累，长期伴随个人或组织']]
  ],
  'en-US': [
    ['Automation Level', 'How far routine operation can run autonomously through AI, CLI tools, or the system after initialization.', 'Excludes the initial design of the method. High automation does not imply AI decision authority or maintenance-free operation.', ['People do most of the work; AI only assists', 'People perform most steps; AI handles selected parts', 'People and AI work together, with recurring manual checkpoints', 'AI handles most of the process; people intervene at a few checkpoints', 'Apart from initialization or exceptions, routine operation is largely autonomous']],
    ['Project Generality', 'The range of project types and work contexts in which the method applies.', 'This describes breadth, not quality. A specialized method can be excellent while scoring low on generality.', ['One specific, clearly defined scenario', 'A narrow professional domain', 'A whole domain, such as software development', 'Multiple domains and most knowledge-work projects', 'Almost any project involving human–AI collaboration']],
    ['Activation Ease', 'How little effort it takes to go from choosing the method to installing, initializing, configuring, integrating, and using it.', 'Covers initialization, configuration, and project adaptation—not just software installation.', ['Extensive learning, design, configuration, and project changes', 'Substantial manual preparation and customization', 'Standard configuration plus some project adaptation', 'Only a small amount of configuration', 'Ready to use immediately after installation or initialization']],
    ['Maintenance Ease', 'How little ongoing human effort is needed once the method is running steadily.', 'Distinct from automation: routine execution may be highly automated while keeping the system useful still requires merging, distribution, and human review.', ['Frequent, continuous, intensive manual maintenance', 'Relatively frequent manual maintenance', 'Periodic human involvement', 'Occasional maintenance or a few confirmations', 'Almost no manual maintenance except for exceptions']],
    ['Scope of Effect', 'The scope of tasks, projects, or work by a person or organization that the method’s outputs can continue to serve.', 'Progresses from a single task to a project phase, a complete project, multiple projects, and long-term practice by a person or organization. This is not a value score for the method or a measure of coverage within one project.', ['Primarily useful for a single task', 'Primarily useful for one project phase', 'Useful throughout one complete project lifecycle', 'Useful over the long term across multiple projects', 'Can keep accumulating and remain useful to a person or organization over time']]
  ]
};

export function renderDecisionGuidance(language) {
  if (language === 'zh-CN') return `### 主要决策方说明

方法论完成初始化后，在日常运行过程中，大部分具体判断和处理选择由谁作出。

| 分类 | 判断依据 |
| ---- | -------- |
| AI 主导 | 人设定目标和边界，AI 判断何时处理、采用什么方式、结果如何落档；人只在少数节点确认。 |
| 人主导 | 人作出大部分具体判断和选择，AI 主要辅助或执行。 |
| 人机协同 | 双方在日常流程中有固定判断职责，经常共同决定，不只是异常时请人确认。 |

AI 执行大部分工作，不等于 AI 作出大部分决策。这一分类不替代人的最终授权与责任边界，也不扩大 AI 的操作权限。`;
  if (language === 'en-US') return `### Primary Decision-maker

Who makes most specific judgments and handling choices during routine operation after the method has been initialized.

| Category | Criteria |
| ---- | ---- |
| AI-led | People set goals and boundaries. AI decides when to act, how to handle the work, and how to record results; people confirm at a few checkpoints. |
| Human-led | People make most specific judgments and choices; AI mainly assists or executes. |
| Human + AI | Both have recurring decision responsibilities and regularly decide together—not only when exceptions require human confirmation. |

AI doing most of the work does not mean AI makes most decisions. This classification does not replace final human authorization or responsibility, or expand AI permissions.`;
  throw new Error('不支持的主要决策方说明语言');
}

export function renderScoringChapter(language, details = '') {
  const english = language === 'en-US';
  const marker = english ? 'EN-US' : 'ZH-CN';
  const introduction = english
    ? 'The profile at the top describes how the method operates; it is not a certification or ranking. All five dimensions use integer levels from 1 to 5, with a fixed axis order and scale. Higher is not always better, and no overall score is calculated.\n\nCurrent levels are assessed for project mirror mode only. Planned shared baselines, automatic partitioning, and MCP capabilities are not counted. The human/AI maintenance split is a separate estimate—not measured hours, value contribution, or decision authority.'
    : '顶部画像描述方法论的运行特征，不是能力认证或排名。五个维度统一使用 1–5 整数、固定轴序和量程；高分不代表方法论一定更好，不计算综合总分。\n\n当前评分仅评价已支持的项目镜像模式，不计入规划中的共享基线、自动分区或 MCP 能力。人／AI 维护投入比另行标注为估计，不代表实测工时、价值贡献或决策权。';
  const sections = SCORING[language].map(([name, definition, note, levels]) => `### ${name}\n\n${definition}\n\n${note}\n\n| ${english ? 'Level | Definition' : '分值 | 定义'} |\n| ---- | ---- |\n${levels.map((level, index) => `| ${index + 1} | ${level} |`).join('\n')}`).join('\n\n');
  return `<!-- AQUELITY:PROFILE-SCORING:${marker}:START -->\n\n\n## ${english ? 'Method Profile and Scoring Standards' : '方法论画像与评分标准'}\n\n${introduction}\n\n### ${english ? 'Current Profile and Rationale' : '当前画像与评分依据'}\n\n${details}\n\n${renderDecisionGuidance(language)}\n\n${sections}\n<!-- AQUELITY:PROFILE-SCORING:${marker}:END -->`;
}

export function replaceScoringChapter(readme, language, details = '') {
  const marker = language === 'en-US' ? 'EN-US' : 'ZH-CN';
  const start = `<!-- AQUELITY:PROFILE-SCORING:${marker}:START -->`;
  const end = `<!-- AQUELITY:PROFILE-SCORING:${marker}:END -->`;
  const toc = readme.indexOf(language === 'en-US' ? '## Table of Contents' : '## 目录');
  if (readme.split(start).length !== 2 || readme.split(end).length !== 2 || toc < 0 || readme.indexOf(start) < toc || readme.indexOf(end) < readme.indexOf(start)) {
    throw new Error('评分标准正文托管标记缺失、重复或位置错误');
  }
  const newline = readme.includes('\r\n') ? '\r\n' : '\n';
  return readme.slice(0, readme.indexOf(start)) + renderScoringChapter(language, details).replace(/\n/g, newline) + readme.slice(readme.indexOf(end) + end.length);
}
