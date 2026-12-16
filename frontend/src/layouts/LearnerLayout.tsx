import { paths } from '@/app/paths'
import { WorkspaceLayout } from './WorkspaceLayout'
import type { WorkspaceLayoutProps } from './WorkspaceLayout'

export function LearnerLayout(props: WorkspaceLayoutProps) {
  return <WorkspaceLayout label="Learner" profilePath={paths.learner + '/profile'} {...props} />
}
