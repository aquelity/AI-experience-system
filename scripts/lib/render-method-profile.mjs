// 纯 SVG 布局，无网络资源；数据及颜色编码不表示综合排名。
export function renderProfileCard(profile, { axes, consumers, authorities, escapeXml, text: translation }) {
  const t = translation ?? { language: 'zh-CN', heading: '方法论画像', mode: '镜像模式', primary: '主要使用对象', authority: '关键决策归属', effort: '维护投入比', estimate: '估计', aiEffort: 'AI 的维护投入', humanEffort: '人的维护投入', scope: '适用范围：', footer: '统一 1–5 级 · 作者评估，非实测工时 · 投入比不代表价值或决策权' };
  const english = t.language === 'en-US';
  const round = value => Math.round(value * 100) / 100;
  const point = (radius, index) => {
    const angle = -Math.PI / 2 + index * Math.PI * 2 / 5;
    return [round(183 + radius * Math.cos(angle)), round(224 + radius * Math.sin(angle))];
  };
  const polygon = radii => radii.map((radius, index) => point(radius, index).join(',')).join(' ');
  const text = (x, y, value, attrs = '') => `<text x="${x}" y="${y}" ${attrs}>${escapeXml(value)}</text>`;
  // 装饰图标与文字并存；内联路径避免 Emoji 差异和外部资源依赖。
  const icon = (kind, x, y, size, color) => {
    const paths = kind === 'ai'
      ? '<rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4M2 11v5m20-5v5M8 16h8"/><circle cx="8.5" cy="12" r="0.9" fill="currentColor" stroke="none"/><circle cx="15.5" cy="12" r="0.9" fill="currentColor" stroke="none"/>'
      : '<circle cx="12" cy="7.5" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>';
    return `<g data-icon="${kind}" aria-hidden="true" transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" color="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;
  };
  const roleIcon = (role, x, y, color) => {
    if (role === 'human-and-ai' || role === 'hybrid') {
      return icon('ai', x, y + 2, 18, color) + icon('human', x + 13, y + 2, 18, color);
    }
    return icon(role === 'human-first' || role === 'human-led' ? 'human' : 'ai', x, y, 23, color);
  };
  const positioned = [
    [183, 88, 112], [301, 176, 201], [260, 333, 358], [105, 333, 358], [61, 176, 201]
  ];
  const labels = axes.map(([key, label], index) => {
    const [x, labelY, scoreY] = positioned[index];
    return text(x, labelY, label, 'class="axis" text-anchor="middle"') + text(x, scoreY, profile.radar[key], 'class="score" text-anchor="middle"');
  }).join('\n');
  const grid = Array.from({ length: 5 }, (_, index) => `<polygon points="${polygon(Array(5).fill((index + 1) * 19.2))}" fill="none" stroke="#d4deef" stroke-width="${index === 4 ? 1.2 : 0.8}"/>`).join('\n');
  const spokes = axes.map((_, index) => { const [x, y] = point(96, index); return `<path d="M183 224 L${x} ${y}" stroke="#d4deef" stroke-width="0.8"/>`; }).join('\n');
  const points = axes.map(([key]) => profile.radar[key] * 19.2);
  const marks = points.map((radius, index) => { const [x, y] = point(radius, index); return `<circle cx="${x}" cy="${y}" r="4.5" fill="#2757d9" stroke="white" stroke-width="2"/>`; }).join('\n');
  const scope = profile.applicableScenarios.join(' · ');
  const features = profile.systemCharacteristics.join(' · ');
  const estimatedUnits = value => [...value].reduce((sum, char) => sum + (/[\x20-\x7e]/.test(char) ? 0.6 : 1), 0);
  const fit = (value, width, fontSize) => estimatedUnits(value) * fontSize > width ? `textLength="${width}" lengthAdjust="spacingAndGlyphs"` : '';
  const humanWidth = round(384 * profile.maintenanceEffortSplit.human / 100);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="420" viewBox="0 0 840 420" role="img" aria-labelledby="title description" lang="${t.language}">
<title id="title">${escapeXml(profile.title)} · ${escapeXml(t.heading)}</title>
<desc id="description">${escapeXml(axes.map(([key, label]) => `${label} ${profile.radar[key]}`).join(' / '))}${english ? '. Estimated maintenance effort: human' : '。维护投入比（估计）：人'} ${profile.maintenanceEffortSplit.human}% / AI ${profile.maintenanceEffortSplit.ai}%. ${escapeXml(profile.disclaimer)}</desc>
<defs>
<linearGradient id="canvas" x2="1" y2="1"><stop stop-color="#fbfdff"/><stop offset="1" stop-color="#fffaf0"/></linearGradient>
<linearGradient id="ink" x2="1" y2="1"><stop stop-color="#3c73f6"/><stop offset="1" stop-color="#2445b5"/></linearGradient>
<linearGradient id="plot" y2="1" x2="0"><stop stop-color="#4e80ff" stop-opacity="0.26"/><stop offset="1" stop-color="#4e80ff" stop-opacity="0.06"/></linearGradient>
</defs>
<style>text{font-family:"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif;fill:#182945}.axis{font-size:17px;fill:#405574}.score{font-family:Bahnschrift,"Segoe UI",sans-serif;font-size:24px;font-weight:700;fill:#2757d9;font-variant-numeric:tabular-nums}.caption{font-size:13px;fill:#667991}.role{font-size:21px;font-weight:700}.number{font-family:Bahnschrift,"Segoe UI",sans-serif;font-weight:600;font-variant-numeric:tabular-nums}</style>
${english ? '<style>.axis{font-size:14px}.caption{font-size:11px}.role{font-size:20px}</style>' : ''}
<rect x="1" y="1" width="838" height="418" rx="20" fill="url(#canvas)" stroke="#dce3ee"/>
<rect x="24" y="23" width="5" height="23" rx="2.5" fill="#2757d9"/>
${text(40, 42, t.heading, 'font-size="21" font-weight="700"')}
${text(english ? 225 : 206, 40, profile.title, `font-size="14" fill="#667991" ${fit(profile.title, 340, 14)}`)}
<rect x="697" y="20" width="119" height="28" rx="14" fill="#fff0cf"/>
${text(756, 39, t.mode, `font-size="${english ? 10 : 12}" text-anchor="middle" style="fill:#8b5f18"`)}
${grid}
${spokes}
${Array.from({ length: 5 }, (_, i) => text(188, 227 - (i + 1) * 19.2, i + 1, 'font-size="9" style="fill:#8191a9"')).join('\n')}
<polygon points="${polygon(points)}" fill="url(#plot)" stroke="#2757d9" stroke-width="2.5" stroke-linejoin="round"/>
${marks}
${labels}
<path d="M354 75 V362" stroke="#e1e8f2"/>
<rect x="380" y="73" width="198" height="66" rx="12" fill="#f0f5ff" stroke="#dfe8fb"/>
<rect x="591" y="73" width="221" height="66" rx="12" fill="#fff8e9" stroke="#f4e9cb"/>
${text(396, 96, t.primary, 'class="caption"')}
${roleIcon(profile.primaryConsumer, 396, 104, '#2757d9')}
${text(432, 124, consumers[profile.primaryConsumer], 'class="role" style="fill:#2757d9"')}
${text(607, 96, t.authority, 'class="caption"')}
${roleIcon(profile.decisionAuthority, 607, 104, '#8b5f18')}
${text(643, 124, authorities[profile.decisionAuthority], 'class="role" style="fill:#8b5f18"')}
<rect x="380" y="154" width="432" height="151" rx="14" fill="#eef4ff"/>
${text(402, 181, t.effort, 'font-size="14" font-weight="600"')}
<rect x="754" y="166" width="38" height="21" rx="10" fill="#dce7ff"/>
${text(773, 181, t.estimate, 'font-size="11" text-anchor="middle" style="fill:#4264ad"')}
${text(402, 236, `${profile.maintenanceEffortSplit.ai}%`, 'class="number" font-size="48" style="fill:#2757d9"')}
${text(788, 236, `${profile.maintenanceEffortSplit.human}%`, 'class="number" font-size="34" text-anchor="end" style="fill:#b77918"')}
${icon('ai', 402, 245, 17, '#2757d9')}
${text(425, 259, t.aiEffort, 'class="caption"')}
${icon('human', english ? 623 : 687, 245, 17, '#b77918')}
${text(788, 259, t.humanEffort, 'class="caption" text-anchor="end"')}
<rect x="404" y="278" width="384" height="9" rx="4.5" fill="url(#ink)"/>
<rect x="${round(788 - humanWidth)}" y="278" width="${humanWidth}" height="9" rx="4.5" fill="#e8a437"/>
${text(380, 335, `${t.scope}${scope}`, `font-size="${english ? 14 : 16}" ${fit(`${t.scope}${scope}`, 432, english ? 14 : 16)}`)}
${text(380, 362, features, `class="caption" ${fit(features, 432, english ? 11 : 13)}`)}
<path d="M24 380 H816" stroke="#e4e8ee"/>
${text(420, 403, t.footer, `font-size="${english ? 10 : 12}" text-anchor="middle" style="fill:#6d7c92"`)}
</svg>\n`;
}
