import type { MethodCatalog, MethodDescriptor } from '../src/catalog.js';
import type { MethodManifest } from '../src/types.js';
export function validateCatalog(value: unknown): MethodCatalog;
export function validateSeriesSeed(value: unknown, methodId: string): Record<string, unknown>;
export function validatePackage(root: string, descriptor: MethodDescriptor): Promise<MethodManifest>;
export function projectPayloadFiles(descriptor: MethodDescriptor): string[];
