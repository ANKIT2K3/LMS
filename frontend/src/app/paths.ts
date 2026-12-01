export const paths = {
  auth: '/auth',
  login: '/auth/login',
  register: '/auth/register',
  forgotPassword: '/auth/forgot-password',
  trainer: '/trainer',
  learner: '/learner',
} as const

export type Role = 'trainer' | 'learner'

export function roleHome(role: Role) {
  return paths[role]
}

export function postLoginPath(role: Role, returnTo: unknown) {
  const home = roleHome(role)
  if (typeof returnTo === 'string' && (returnTo === home || /^[/](trainer|learner)[/?#]/.test(returnTo))) {
    const destination = new URL(returnTo, 'https://lms.invalid')
    if (
      destination.origin === 'https://lms.invalid'
      && (destination.pathname === home || destination.pathname.startsWith(`${home}/`))
    ) {
      return destination.pathname + destination.search + destination.hash
    }
  }
  return home
}
