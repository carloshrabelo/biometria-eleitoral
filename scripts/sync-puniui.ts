// Copies the PuniUI components into src/puniui (`pnpm sync:puniui <path to the PuniUI checkout>`).
// PuniUI is distributed as copied files (like shadcn/ui): the app uses unmodified copies, in the same folder
// structure as the PuniUI repository, so the relative imports keep working. The ENTRIES list says what the app
// uses; the script follows each file's relative imports and also copies what they import.
// After syncing: pnpm exec tsc -b && pnpm test, and check the diff.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

/** PuniUI files the app uses, relative to src/ in the PuniUI repository. */
export const ENTRIES = [
  'styles/theme.css',
  'components/ui/app-bar.tsx',
  'components/ui/avatar.tsx',
  'components/ui/badge.tsx',
  'components/ui/breadcrumbs.tsx',
  'components/ui/button.tsx',
  'components/ui/button-group.tsx',
  'components/ui/chart/bar-chart.tsx',
  'components/ui/chart/donut-chart.tsx',
  'components/ui/checkbox.tsx',
  'components/ui/descriptions.tsx',
  'components/ui/dialog.tsx',
  'components/ui/radio-group.tsx',
  'components/ui/select.tsx',
  'components/ui/slider.tsx',
  'components/ui/statistic.tsx',
  'components/ui/pagination.tsx',
  'components/ui/switch.tsx',
  'components/ui/tag.tsx',
  'components/ui/text-field.tsx',
  'lib/utils.ts',
]

const root = resolve(import.meta.dirname, '..')
const target = join(root, 'src', 'puniui')

/** A file's relative imports (static, dynamic and `export … from`). */
function relativeImports(source: string) {
  return [...source.matchAll(/(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+)'/g)].map(([, path]) => path)
}

/** The file a relative import points to (with or without extension, or an index). */
function resolveImport(fromFile: string, spec: string) {
  const base = resolve(dirname(fromFile), spec)
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')])
    if (existsSync(candidate) && !candidate.endsWith('/')) {
      try {
        readFileSync(candidate)
        return candidate
      } catch {
        // it is a folder: try the next one
      }
    }
  throw new Error(`import não encontrado: ${spec} em ${fromFile}`)
}

/** The ENTRIES files and everything they import, relative to the PuniUI src/. */
export function closure(puniSrc: string) {
  const seen = new Set<string>()
  const visit = (file: string) => {
    if (seen.has(file)) return
    seen.add(file)
    if (!/\.tsx?$/.test(file)) return
    for (const spec of relativeImports(readFileSync(file, 'utf8'))) visit(resolveImport(file, spec))
  }
  for (const entry of ENTRIES) visit(join(puniSrc, entry))
  return [...seen].map((file) => relative(puniSrc, file)).sort()
}

// Only runs as a script (Node 22 does not have import.meta.main yet).
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const checkout = process.argv[2]
  if (!checkout) throw new Error('uso: pnpm sync:puniui <caminho do checkout da PuniUI>')
  const puniSrc = resolve(checkout, 'src')
  const files = closure(puniSrc)
  // Deletes the previous copies (whatever left PuniUI or ENTRIES goes away), except the documentation.
  for (const entry of existsSync(target) ? readdirSync(target) : [])
    if (entry !== 'PUNIUI.md') rmSync(join(target, entry), { recursive: true, force: true })
  for (const file of files) {
    mkdirSync(dirname(join(target, file)), { recursive: true })
    copyFileSync(join(puniSrc, file), join(target, file))
  }
  const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: checkout, encoding: 'utf8' }).trim()
  writeFileSync(join(target, 'VERSION'), `${commit}\n`)
  console.log(`${files.length} arquivos da PuniUI ${commit} em src/puniui`)
}
