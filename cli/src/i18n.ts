import { AsyncLocalStorage } from 'node:async_hooks';

export type Language = 'zh-CN' | 'en-US';
export type UiLanguage = Language | 'bilingual';
const scope = new AsyncLocalStorage<UiLanguage>();
export function uiLanguage(): UiLanguage { return scope.getStore() ?? 'zh-CN'; }
export function withUi<T>(language: UiLanguage, action: () => T): T { return scope.run(language, action); }
export function msg(zh: string, en: string): string {
  return uiLanguage() === 'en-US' ? en : uiLanguage() === 'bilingual' ? `${zh} / ${en}` : zh;
}
export function parseLanguage(value: string): Language {
  if (value !== 'zh-CN' && value !== 'en-US') throw new Error(msg(`LANGUAGE_INVALID：仅支持 zh-CN、en-US；收到 ${value}`, `LANGUAGE_INVALID: expected zh-CN or en-US; received ${value}`));
  return value;
}
