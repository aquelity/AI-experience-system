import { msg } from './i18n.js';

export const CHECKS_START = '<!-- AQUELITY:COMPLETION-CHECKS:START -->';
export const CHECKS_END = '<!-- AQUELITY:COMPLETION-CHECKS:END -->';
type Region = { start: number; end: number; innerStart: number; innerEnd: number };

function fail(): never {
  throw new Error(msg('AGENTS.md 托管标记或自检区异常，未修改文件。请先人工核对。', 'AGENTS.md managed markers or completion checks are invalid. No file was changed; review them manually.'));
}
function identity(methodId: string): void {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(methodId) || methodId === 'completion-checks') throw new Error('METHOD_ID_INVALID');
}
function ruleMarkers(methodId: string): [string, string] {
  identity(methodId); const key = methodId.toUpperCase();
  return [`<!-- AQUELITY:${key}:START -->`, `<!-- AQUELITY:${key}:END -->`];
}
function checkMarkers(methodId: string): [string, string] {
  identity(methodId); return [`<!-- AQUELITY:CHECK:${methodId}:START -->`, `<!-- AQUELITY:CHECK:${methodId}:END -->`];
}
function region(text: string, start: string, end: string): Region | null {
  const starts = text.split(start).length - 1, ends = text.split(end).length - 1;
  if (!starts && !ends) return null;
  const a = text.indexOf(start), b = text.indexOf(end);
  if (starts !== 1 || ends !== 1 || b < a + start.length) fail();
  return { start: a, end: b + end.length, innerStart: a + start.length, innerEnd: b };
}
const replace = (text: string, span: Region, value: string) => text.slice(0, span.start) + value + text.slice(span.end);
const overlap = (a: Region, b: Region) => a.start < b.end && b.start < a.end;

function checks(text: string): { shared: Region | null; items: Map<string, Region> } {
  const shared = region(text, CHECKS_START, CHECKS_END), items = new Map<string, Region>();
  const commonResidue = text.replaceAll(CHECKS_START, '').replaceAll(CHECKS_END, '');
  if (/<!--\s*AQUELITY:COMPLETION-CHECKS\b/.test(commonResidue)) fail();
  const tags = /<!-- AQUELITY:CHECK:([a-z0-9]+(?:-[a-z0-9]+)*):(START|END) -->/g;
  const ids = new Set([...text.matchAll(tags)].map(match => match[1]));
  if (/<!--\s*AQUELITY:CHECK:/.test(text.replace(tags, ''))) fail();
  for (const id of ids) {
    const span = region(text, ...checkMarkers(id));
    if (!span || !shared || span.start < shared.innerStart || span.end > shared.innerEnd) fail();
    if ([...items.values()].some(previous => overlap(previous, span))) fail();
    items.set(id, span);
  }
  return { shared, items };
}

function ruleRegions(text: string, shared: Region | null): Map<string, Region> {
  const tags = /<!-- AQUELITY:([A-Z0-9-]+):(START|END) -->/g;
  const keys = new Set([...text.matchAll(tags)].map(match => match[1]).filter(key => key !== 'COMPLETION-CHECKS'));
  const residue = text.replace(/<!-- AQUELITY:CHECK:[^>]+-->/g, '').replace(tags, '');
  if (/<!--\s*AQUELITY:[A-Z0-9-]+:/.test(residue)) fail();
  const result = new Map<string, Region>();
  for (const key of keys) {
    const span = region(text, `<!-- AQUELITY:${key}:START -->`, `<!-- AQUELITY:${key}:END -->`);
    if (!span || shared && overlap(span, shared) || [...result.values()].some(previous => overlap(previous, span))) fail();
    result.set(key, span);
  }
  return result;
}

export function parseAgentTemplate(source: string, methodId: string): { rules: string; checkBlock: string | null; checkRegion: string | null } {
  identity(methodId); source = source.replace(/\r\n/g, '\n').trim();
  if (!source) throw new Error(msg('规则源为空。', 'The rule source is empty.'));
  const parsed = checks(source), own = parsed.items.get(methodId);
  ruleRegions(source, parsed.shared);
  if (parsed.shared && (parsed.items.size !== 1 || !own)) fail();
  const checkBlock = own ? source.slice(own.start, own.end) : null;
  if (own && !/^\s*- \[ \] \S/m.test(source.slice(own.innerStart, own.innerEnd))) fail();
  const checkRegion = parsed.shared ? source.slice(parsed.shared.start, parsed.shared.end) : null;
  let rules = parsed.shared ? replace(source, parsed.shared, '').trim() : source;
  const wrapped = region(rules, ...ruleMarkers(methodId));
  if (wrapped) {
    if (replace(rules, wrapped, '').trim()) fail();
    rules = rules.slice(wrapped.innerStart, wrapped.innerEnd).trim();
  }
  if (!rules || /<!--\s*AQUELITY:/.test(rules)) throw new Error(msg('规则源为空或包含其他托管标记。', 'The rule source is empty or contains other managed markers.'));
  return { rules, checkBlock, checkRegion };
}

function append(text: string, block: string, newline: string): string {
  return `${text}${text ? text.endsWith('\n') ? newline : newline + newline : ''}${block}${newline}`;
}

// 纯文本合成，文件写入/复核/回退仍由原有安装事务负责。
// source=null只移除指定方法论；本轮不增加CLI卸载命令。
export function composeAgentRules(current: string, source: string | null, methodId: string): string {
  const markers = ruleMarkers(methodId), initial = checks(current), ownRule = ruleRegions(current, initial.shared).get(methodId.toUpperCase());
  const newline = current.includes('\r\n') ? '\r\n' : '\n';
  const template = source === null ? null : parseAgentTemplate(source, methodId);
  let next = current;
  if (template) {
    const block = `${markers[0]}${newline}${newline}${template.rules.replace(/\n/g, newline)}${newline}${newline}${markers[1]}`;
    next = ownRule ? replace(next, ownRule, block) : initial.shared
      ? next.slice(0, initial.shared.start) + block + newline + newline + next.slice(initial.shared.start)
      : append(next, block, newline);
  } else if (ownRule) next = replace(next, ownRule, '');
  const existing = checks(next), item = existing.items.get(methodId);
  if (template?.checkBlock) {
    const block = template.checkBlock.replace(/\n/g, newline);
    if (item) next = replace(next, item, block);
    else if (existing.shared) {
      const at = existing.shared.innerEnd;
      next = next.slice(0, at) + newline + block + newline + next.slice(at);
    } else next = append(next, template.checkRegion!.replace(/\n/g, newline), newline);
  } else if (item) next = replace(next, item, '');
  return next;
}

export function inspectAgentRules(text: string, methodId: string, requireCheck = false): boolean {
  try {
    ruleMarkers(methodId); const parsed = checks(text), own = ruleRegions(text, parsed.shared).get(methodId.toUpperCase());
    if (!own || !text.slice(own.innerStart, own.innerEnd).trim()) return false;
    const item = parsed.items.get(methodId);
    return !requireCheck || !!item && /^\s*- \[[ xX]\] \S/m.test(text.slice(item.innerStart, item.innerEnd));
  } catch { return false; }
}
