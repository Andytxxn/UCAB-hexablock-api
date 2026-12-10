import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

export const SRC_DIR = resolve(__dirname, '../../src');

export type SourceFile = { path: string; source: string };

// Clean Architecture rings, innermost first. A file may import its own ring or an inner one, never an outer one.
const RING: Record<string, number> = {
  domain: 0, // entities
  application: 1, // use cases
  presentation: 2, // interface adapters: HTTP controllers and DTOs
  infrastructure: 2, // interface adapters: database, security, level files
  main: 3, // frameworks & drivers: composition root and CLI
};

// The two inner rings must stay framework-free (CLAUDE.md: no NestJS or Drizzle imports there).
const FRAMEWORK_FREE_RING = 1;
const FRAMEWORK =
  /^(@nestjs|@electric-sql)\/|^(drizzle-orm|drizzle-kit|pg|express|argon2|rxjs|class-validator|class-transformer|reflect-metadata)(\/|$)/;

// Static imports, re-exports, side-effect imports, require() and dynamic import().
export const IMPORT =
  /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|(?:require|import)\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

const SOURCE_EXTENSION = /\.ts$/;

function ringOf(path: string): number | undefined {
  const fromSrc = relative(SRC_DIR, path);
  if (fromSrc.startsWith('..')) return undefined;
  // A file directly under src/ (app.module.ts, main.ts) has no ring: it belongs to the framework bootstrap.
  return RING[fromSrc.split(sep)[0] ?? ''];
}

export function readSourceFiles(dir: string): SourceFile[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((name) => SOURCE_EXTENSION.test(name))
    .map((name) => join(dir, name))
    .map((path) => ({ path, source: readFileSync(path, 'utf8') }));
}

export function findDependencyViolations(files: SourceFile[]): string[] {
  const violations: string[] = [];
  for (const { path, source } of files) {
    const ring = ringOf(path);
    if (ring === undefined) continue;
    for (const match of source.matchAll(IMPORT)) {
      const specifier = match[1] ?? match[2] ?? match[3] ?? '';
      const where = `${relative(SRC_DIR, path)} -> '${specifier}'`;
      if (!specifier.startsWith('.')) {
        if (ring <= FRAMEWORK_FREE_RING && FRAMEWORK.test(specifier))
          violations.push(`${where}: framework import in an inner ring`);
        continue;
      }
      const targetRing = ringOf(resolve(dirname(path), specifier));
      if (targetRing !== undefined && targetRing > ring)
        violations.push(`${where}: points outward`);
    }
  }
  return violations;
}
