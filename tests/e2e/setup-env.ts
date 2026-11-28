// Runs before every e2e test file, in that file's own worker, so it never leaks between suites.
process.env.JWT_SECRET = 'e2e-test-secret-that-is-long-enough-for-hs256';
