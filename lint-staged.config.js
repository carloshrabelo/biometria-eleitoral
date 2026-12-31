// Runs before each commit (.husky/pre-commit), on the staged files only:
// - formats with oxfmt and puts the result back in the commit;
// - runs oxlint (type-aware) on the TypeScript files;
// - checks the whole project's types when there is TypeScript (tsc -b takes no file list).
export default {
  '*': 'oxfmt --no-error-on-unmatched-pattern',
  '*.{ts,tsx}': ['oxlint --type-aware --no-error-on-unmatched-pattern', () => 'tsc -b'],
}
