import { execFileSync } from 'node:child_process'

const [team, base = 'origin/main'] = process.argv.slice(2)
const teams = ['auth', 'trainer', 'learner']

if (!teams.includes(team) || base.startsWith('-')) {
  console.error('Usage: npm run check:scope -- <auth|trainer|learner> [base-ref]')
  process.exit(2)
}

const allowed = `frontend/src/features/${team}/`
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const paths = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', `${base}...HEAD`, '--'], {
  cwd: root,
  encoding: 'utf8',
}).split('\0').filter(Boolean)
const outside = paths.filter((path) => !path.startsWith(allowed))

if (outside.length) {
  console.error(`Changes outside ${allowed}:`)
  for (const path of outside) console.error(`  ${path}`)
  process.exitCode = 1
} else {
  console.log(`All ${team} branch changes are within ${allowed}`)
}
