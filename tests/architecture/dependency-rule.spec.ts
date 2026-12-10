import { join } from 'node:path';

import { findDependencyViolations, readSourceFiles, SRC_DIR } from './dependency-rule';

const file = (path: string, source: string) => ({ path: join(SRC_DIR, path), source });

describe('dependency rule: imports point inward and the inner rings import no framework', () => {
  it('should_report_a_violation_when_the_domain_imports_the_application', () => {
    // Arrange
    const files = [
      file(
        'domain/user/user.ts',
        "import { IClock } from '../../application/ports/out/clock.port';",
      ),
    ];

    // Act
    const violations = findDependencyViolations(files);

    // Assert
    expect(violations).toHaveLength(1);
  });

  it.each([
    'infrastructure/persistence/schema',
    'presentation/http/auth/dto/login.dto',
    'main/tokens',
  ])('should_report_a_violation_when_a_use_case_imports_%s', (outer) => {
    // Arrange
    const files = [
      file('application/use-cases/login.use-case.ts', `import { X } from '../../${outer}';`),
    ];

    // Act
    const violations = findDependencyViolations(files);

    // Assert
    expect(violations).toHaveLength(1);
  });

  it.each([
    '@nestjs/common',
    'drizzle-orm',
    'drizzle-orm/pg-core',
    'pg',
    'argon2',
    'class-validator',
  ])('should_report_a_violation_when_an_inner_ring_imports_%s', (framework) => {
    // Arrange
    const files = [
      file('domain/user/user.ts', `import { X } from '${framework}';`),
      file('application/use-cases/login.use-case.ts', `import { Y } from '${framework}';`),
    ];

    // Act
    const violations = findDependencyViolations(files);

    // Assert
    expect(violations).toHaveLength(2);
  });

  it('should_accept_the_imports_when_they_point_inward_or_stay_in_their_ring', () => {
    // Arrange
    const files = [
      file(
        'application/use-cases/login.use-case.ts',
        "import { Email } from '../../domain/user/email';\nimport { ILoginUseCase } from '../ports/in/login.port';",
      ),
      file(
        'infrastructure/persistence/drizzle-user.repository.ts',
        "import { eq } from 'drizzle-orm';\nimport { User } from '../../domain/user/user';",
      ),
      file(
        'main/auth.module.ts',
        "import { Module } from '@nestjs/common';\nimport { AuthController } from '../presentation/http/auth/auth.controller';",
      ),
    ];

    // Act
    const violations = findDependencyViolations(files);

    // Assert
    expect(violations).toEqual([]);
  });

  it('should_find_no_violation_when_scanning_the_real_src_directory', () => {
    // Arrange
    const files = readSourceFiles(SRC_DIR);

    // Act
    const violations = findDependencyViolations(files);

    // Assert
    expect(files.length).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });
});
