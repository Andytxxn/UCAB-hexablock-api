import { existsSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

import { IMPORT, readSourceFiles, SourceFile, SRC_DIR } from './dependency-rule';

export const TESTS_DIR = resolve(__dirname, '..');
const TESTING_APIS_DIR = resolve(TESTS_DIR, 'support/api');

/** The folders of tests/ whose suites speak only through a Testing API (docs/TESTING.md). */
const SUITES_BEHIND_A_TESTING_API = ['unit'];

const TEST_FILE = /[.-]spec\.ts$/;
/** What only a Testing API may use: assertions and Jest's mocks. */
const FORBIDDEN_IN_A_TEST: readonly [RegExp, string][] = [
  [/\bexpect\s*\(/, 'expect('],
  [/\bjest\.fn\b/, 'jest.fn'],
  [/\bjest\.mock\b/, 'jest.mock'],
];

const posix = (path: string) => path.split(sep).join('/');
const inside = (dir: string, path: string) => !relative(dir, path).startsWith('..');

const specifiersOf = (source: string): string[] =>
  [...source.matchAll(IMPORT)].map((match) => match[1] ?? match[2] ?? match[3] ?? '');

/** The test files of src/: every test lives in tests/, so a test next to the code is not run by Jest. */
export function findTestFilesInSrc(files: SourceFile[]): string[] {
  return files
    .map(({ path }) => posix(relative(SRC_DIR, path)))
    .filter((path) => TEST_FILE.test(path));
}

/** The production files of src/ that import something of tests/. */
export function findImportsOfTestsInSrc(files: SourceFile[]): string[] {
  const found: string[] = [];
  for (const { path, source } of files) {
    if (TEST_FILE.test(path)) continue;
    for (const specifier of specifiersOf(source)) {
      if (specifier.startsWith('.') && inside(TESTS_DIR, resolve(dirname(path), specifier)))
        found.push(`${posix(relative(SRC_DIR, path))} -> '${specifier}'`);
    }
  }
  return found;
}

/** What the tests behind a Testing API do besides talking to it: other imports, assertions, mocks. */
export function findTestsOffTheirTestingApi(files: SourceFile[]): string[] {
  const found: string[] = [];
  for (const { path, source } of files) {
    const where = posix(relative(TESTS_DIR, path));
    if (!TEST_FILE.test(path)) continue;
    if (!SUITES_BEHIND_A_TESTING_API.some((folder) => where.startsWith(`${folder}/`))) continue;
    for (const specifier of specifiersOf(source)) {
      const isATestingApi =
        specifier.startsWith('.') && inside(TESTING_APIS_DIR, resolve(dirname(path), specifier));
      if (!isATestingApi) found.push(`${where} -> '${specifier}'`);
    }
    for (const [pattern, name] of FORBIDDEN_IN_A_TEST) {
      if (pattern.test(source)) found.push(`${where} uses ${name}`);
    }
  }
  return found;
}

/** The suites of tests/ that must speak only through a Testing API; a folder not created yet has none. */
export function readSuitesBehindATestingApi(): SourceFile[] {
  return SUITES_BEHIND_A_TESTING_API.map((folder) => resolve(TESTS_DIR, folder))
    .filter((folder) => existsSync(folder))
    .flatMap((folder) => readSourceFiles(folder));
}
