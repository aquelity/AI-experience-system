import type { Language } from './i18n.js';
import type { MethodDescriptor } from './catalog.js';

export interface MethodManifest {
  schemaVersion: number;
  methodId: string;
  methodologyNumber: string;
  displayName: string;
  packageDirectory: string;
  methodologyVersion: string;
  baselineVersion?: string;
  workflow?: 'baseline-cycle' | 'project-local';
  language: string;
  projectPayloadDirectory: string;
  agentRulesFile: string;
  seriesSeedFile?: string;
}

export interface UserConfig {
  schemaVersion: 1;
  aquelityRoot?: string;
  uiLanguage?: Language;
  methods: Record<string, { projects: string[] }>;
}

export type AgentsAction = 'created' | 'appended' | 'updated' | 'unchanged';

export interface EnsureLocalCenterOptions {
  rootParent?: string;
  yes?: boolean;
  language?: Language;
  descriptor?: MethodDescriptor;
}

export interface AttachProjectOptions {
  projectPath?: string;
  yes?: boolean;
  descriptor?: MethodDescriptor;
}

export interface ProjectInstallResult {
  projectRoot: string;
  payloadPath: string;
  agentsPath: string;
  agentsAction: AgentsAction;
  manifest: MethodManifest;
}

export interface PendingScanResult {
  tw: number;
  se: number;
  sp: number;
  total: number;
  warnings: string[];
}
