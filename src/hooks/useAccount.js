import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAccount, fetchNotifications } from '../api'
import { keys } from '../lib/queryClient'
import { buildMonthRows, summarize } from '../lib/fees'
import { useAuth } from '../context/AuthProvider'

export function useAccount() {
  const { session } = useAuth()
  const query = useQuery({
    queryKey: keys.account,
    queryFn: fetchAccount,
    enabled: Boolean(session),
  })

  const derived = useMemo(() => {
    if (!query.data) return { rows: [], summary: null }
    const rows = buildMonthRows(query.data)
    return { rows, summary: summarize(rows) }
  }, [query.data])

  return { ...query, ...derived }
}

export function useNotifications() {
  const { session } = useAuth()
  const query = useQuery({
    queryKey: keys.notifications,
    queryFn: fetchNotifications,
    enabled: Boolean(session),
    refetchInterval: 60_000,
  })
  const unread = useMemo(() => (query.data || []).filter((row) => !row.read_at).length, [query.data])
  return { ...query, unread }
}
