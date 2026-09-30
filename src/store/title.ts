import { useEffect } from 'react'
import { useStore } from './store'

let base = 'Benchmate'

export const baseTitle = () => base

/** Sets the tab title for a page. The focus timer takes over the title while it runs. */
export function usePageTitle(title: string) {
  useEffect(() => {
    base = title ? `${title} — Benchmate` : 'Benchmate'
    if (useStore.getState().timer.phase === 'idle') document.title = base
  }, [title])
}
