import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from '../api'
import { errorText } from '../api/axiosClient'
import { useToast } from '../context/ToastStore'

export function useCatalog() {
  const q = useQuery(['catalog'], api.cards.catalog, { staleTime: 5 * 60000 })
  const banks = q.data?.banks || []
  return { ...q, banks, bank: (id: string) => banks.find(b => b.id === id) }
}
export const useCards = () => useQuery(['cards'], api.cards.list, { staleTime: 60000 })

// Runs an action, then shows what happened and refreshes the lists it affects.
export function useAction<T, R = unknown>(fn: (v: T) => Promise<R>, { done, refresh = [], after }: { done?: string; refresh?: string[]; after?: (r: R) => void } = {}) {
  const qc = useQueryClient(), { showToast } = useToast()
  return useMutation(fn, {
    onSuccess: r => { refresh.forEach(k => qc.invalidateQueries([k])); if (done) showToast(done, 'success'); after?.(r) },
    onError: e => showToast(errorText(e), 'error')
  })
}
export const OFFER_KEYS = ['offers', 'home', 'compare', 'calendar', 'offer']
export function useSaveOffer() {
  return useAction((v: { id: string; on: boolean }) => api.offers.save(v.id, v.on), { refresh: OFFER_KEYS })
}
