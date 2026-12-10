import { join } from 'node:path';

import { readSourceFiles, SRC_DIR } from './dependency-rule';
import {
  findImportsOfTestsInSrc,
  findTestFilesInSrc,
  findTestsOffTheirTestingApi,
  readSuitesBehindATestingApi,
  TESTS_DIR,
} from './test-separation';

const inSrc = (path: string, source = '') => ({ path: join(SRC_DIR, path), source });
const inTests = (path: string, source = '') => ({ path: join(TESTS_DIR, path), source });

describe('test separation: tests live in tests/ and unit tests speak through their Testing API', () => {
  it.each(['domain/user/user.spec.ts', 'presentation/http/auth/auth.e2e-spec.ts'])(
    'should_report_the_file_when_the_test_%s_is_next_to_the_code',
    (path) => {
      // Arrange
      const files = [inSrc(path), inSrc('domain/user/user.ts')];

      // Act
      const testFiles = findTestFilesInSrc(files);

      // Assert
      expect(testFiles).toEqual([path]);
    },
  );

  it('should_report_the_import_when_production_code_imports_the_tests_folder', () => {
    // Arrange
    const files = [
      inSrc(
        'domain/user/user.ts',
        "import { FixedClock } from '../../../tests/support/doubles/fixed-clock';",
      ),
    ];

    // Act
    const imports = findImportsOfTestsInSrc(files);

    // Assert
    expect(imports).toHaveLength(1);
  });

  it('should_accept_the_imports_when_production_code_imports_only_production_code', () => {
    // Arrange
    const files = [
      inSrc(
        'application/use-cases/login.use-case.ts',
        "import { Email } from '../../domain/user/email';\nimport { Injectable } from '@nestjs/common';",
      ),
    ];

    // Act
    const imports = findImportsOfTestsInSrc(files);

    // Assert
    expect(imports).toEqual([]);
  });

  it.each([
    {
      breach: 'imports_production_code',
      source: "import { User } from '../../../src/domain/user/user';",
    },
    {
      breach: 'imports_a_test_double',
      source: "import { FixedClock } from '../../support/doubles/fixed-clock';",
    },
    {
      breach: 'imports_an_object_mother',
      source: "import { UserMother } from '../../support/mothers/user-mother';",
    },
    { breach: 'imports_a_library', source: "import request from 'supertest';" },
    { breach: 'asserts_by_itself', source: "expect(user.role).toBe('player');" },
    { breach: 'makes_a_mock', source: 'const save = jest.fn();' },
    { breach: 'mocks_a_module', source: "jest.mock('argon2');" },
  ])('should_report_the_test_when_a_unit_test_$breach', ({ source }) => {
    // Arrange
    const files = [inTests('unit/domain/progress.spec.ts', source)];

    // Act
    const breaches = findTestsOffTheirTestingApi(files);

    // Assert
    expect(breaches).toHaveLength(1);
  });

  it('should_accept_the_test_when_it_imports_only_its_testing_api', () => {
    // Arrange
    const files = [
      inTests(
        'unit/domain/progress.spec.ts',
        "import { ProgressTestAPI } from '../../support/api/progress-test-api';\nprogress.thenTheProgressIsRefused();",
      ),
    ];

    // Act
    const breaches = findTestsOffTheirTestingApi(files);

    // Assert
    expect(breaches).toEqual([]);
  });

  it('should_accept_the_test_when_it_is_an_integration_test_that_calls_the_adapters', () => {
    // Arrange
    const files = [
      inTests(
        'integration/stored-users.spec.ts',
        "import { User } from '../../src/domain/user/user';\nexpect(1).toBe(1);",
      ),
    ];

    // Act
    const breaches = findTestsOffTheirTestingApi(files);

    // Assert
    expect(breaches).toEqual([]);
  });

  it('should_find_no_test_file_when_scanning_the_src_directory', () => {
    // Arrange
    const files = readSourceFiles(SRC_DIR);

    // Act
    const testFiles = findTestFilesInSrc(files);

    // Assert
    expect(testFiles).toEqual([]);
  });

  it('should_find_no_import_of_the_tests_folder_when_scanning_the_src_directory', () => {
    // Arrange
    const files = readSourceFiles(SRC_DIR);

    // Act
    const imports = findImportsOfTestsInSrc(files);

    // Assert
    expect(imports).toEqual([]);
  });

  it('should_find_only_testing_api_imports_and_no_assertions_when_scanning_the_unit_tests', () => {
    // Arrange
    const files = readSuitesBehindATestingApi();

    // Act
    const breaches = findTestsOffTheirTestingApi(files);

    // Assert
    expect(files.length).toBeGreaterThan(0);
    expect(breaches).toEqual([]);
  });
});
