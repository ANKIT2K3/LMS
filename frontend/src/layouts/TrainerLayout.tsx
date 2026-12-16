import { paths } from '@/app/paths'
import { WorkspaceLayout } from './WorkspaceLayout'
import type { WorkspaceLayoutProps } from './WorkspaceLayout'

export function TrainerLayout(props: WorkspaceLayoutProps) {
  return <WorkspaceLayout label="Trainer" navbarTitle="Trainer workspace" profilePath={paths.trainer + '/profile'} {...props} />
}
