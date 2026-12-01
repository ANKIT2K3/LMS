import type { LucideIcon } from 'lucide-react'
import { generatePath } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import type { SidebarLink } from '@/components/ui'

type NavigationHandle = { label: string; icon: LucideIcon }
export type WorkspaceRoute = RouteObject & { handle?: NavigationHandle }

export function workspaceLinks(basePath: string, routes: WorkspaceRoute[]): SidebarLink[] {
  return routes.flatMap(({ path, index, handle }) => {
    if (!handle) return []
    return [{
      to: index ? basePath : generatePath(`${basePath}/${path}`),
      label: handle.label,
      icon: handle.icon,
      end: index,
    }]
  })
}
