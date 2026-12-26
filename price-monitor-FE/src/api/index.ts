import api from './axiosClient'
import type { Account, Bank, Catalog, Channel, Offer, OfferDetail, Reminder, UserCard } from '../types'

const data = <T>(p: Promise<{ data: { data: T } }>) => p.then(r => r.data.data)
const body = <T = any>(p: Promise<{ data: T }>) => p.then(r => r.data)
type Session = { token: string; user: { id: string; email: string; name?: string; role: 'user' | 'admin' } }

export const auth = {
  register: (p: { name: string; email: string; password: string }) => body<Session>(api.post('/auth/register', p)),
  login: (p: { email: string; password: string }) => body<Session>(api.post('/auth/login', p)),
  forgot: (email: string) => body<{ message: string }>(api.post('/auth/forgot-password', { email })),
  reset: (token: string, password: string) => body<Session>(api.post('/auth/reset-password', { token, password })),
  me: () => body<{ user: Account }>(api.get('/auth/me')).then(r => r.user),
  update: (p: Record<string, unknown>) => body<{ user: Account; token: string }>(api.put('/auth/update', p)),
  remove: (password: string) => body(api.delete('/auth/me', { data: { password } }))
}

export type CardInput = Omit<UserCard, '_id'>
export const cards = {
  catalog: () => data<Catalog>(api.get('/cards/catalog')),
  list: () => data<UserCard[]>(api.get('/cards')),
  create: (c: CardInput) => data<UserCard[]>(api.post('/cards', c)),
  update: (id: string, c: CardInput) => data<UserCard[]>(api.put(`/cards/${id}`, c)),
  remove: (id: string) => data<UserCard[]>(api.delete(`/cards/${id}`))
}

export interface OfferPage { data: Offer[]; total: number; page: number; pages: number; categories: Record<string, number> }
export interface Shop { key: string; name: string }
export interface ShopRow extends Shop { logo: string | null; today: Offer | null; later: Offer | null }
export interface DayBest { date: string; best: (Pick<Offer, 'bankId' | 'saving' | 'discountType' | 'discountValue' | 'upTo' | 'installmentMonths'> & { offerId: string; cardId: string; strength: number }) | null }
export interface Home { today: string; cardCount: number; totalOffers: number; myOffers: number; endingCount: number; newCount: number; picks: Offer[]; onlyToday: Offer[]; shops: ShopRow[]; savedThisMonth: number; ending: Offer[]; reminders: Reminder[] }
export interface Comparison { merchant: string; key: string; logo: string | null; following: boolean; days: DayBest[]; bestAnyDay: Offer | null; offerCount: number; amount: number | null; date: string | null; best: Offer | null; bestToday: Offer | null; perCard: { cardId: string; best: Offer | null; next: Offer | null; others: Offer[] }[]; otherBanks: Offer[] }
export interface Merchant { key: string; name: string; logo: string | null; category: string; offers: number; banks: number }
export type BriefOffer = Pick<Offer, '_id' | 'merchant' | 'title' | 'bank' | 'bankId'>
export interface CalendarDay { date: string; special: { count: number; top: BriefOffer[] }; ending: { count: number; top: BriefOffer[] }; reminders: { _id: string; status: string; offer: BriefOffer }[] }
export interface Source { _id: string; bank: string; bankId: string | null; cardType: 'credit' | 'debit' | 'both'; url?: string; urlCredit?: string; urlDebit?: string; active: boolean; lastRunAt?: string; lastCount?: number; lastError?: string }

export const offers = {
  list: (params: Record<string, string | number | undefined>) => body<OfferPage>(api.get('/offers', { params })),
  home: () => data<Home>(api.get('/offers/home')),
  detail: (id: string) => data<OfferDetail>(api.get(`/offers/${id}`)),
  save: (id: string, on: boolean) => body(on ? api.post(`/offers/${id}/save`) : api.delete(`/offers/${id}/save`)),
  merchants: (q: string) => data<Merchant[]>(api.get('/offers/merchants', { params: { q } })),
  compare: (params: { merchant: string; amount?: string; date?: string }) => data<Comparison>(api.get('/offers/compare', { params })),
  calendar: (month: string) => data<{ month: string; days: CalendarDay[] }>(api.get('/offers/calendar', { params: { month } })),
  sources: () => data<Source[]>(api.get('/offers/sources')),
  createSource: (p: Partial<Source>) => data<Source>(api.post('/offers/sources', p)),
  runSource: (id: string) => body<{ result: { count: number; message: string }; data: Source }>(api.post(`/offers/sources/${id}/run`)),
  removeSource: (id: string) => body(api.delete(`/offers/sources/${id}`))
}

export const shops = {
  add: (merchant: string) => data<Shop[]>(api.post('/shops', { merchant })),
  remove: (key: string) => data<Shop[]>(api.delete(`/shops/${encodeURIComponent(key)}`))
}

// Open to visitors who have not signed up.
export type PublicBank = Pick<Bank, 'id' | 'name' | 'short' | 'color' | 'types' | 'networks' | 'offers'>
export const visitor = {
  summary: () => data<{ banks: PublicBank[]; tiers: string[]; offers: number; shops: Merchant[] }>(api.get('/public/summary')),
  merchants: (q: string) => data<Merchant[]>(api.get('/public/merchants', { params: { q } })),
  compare: (p: { merchant: string; amount?: string; date?: string; cards: CardInput[] }) => data<Comparison & { cards: UserCard[] }>(api.post('/public/compare', p))
}

export const reminders = {
  list: () => data<Reminder[]>(api.get('/reminders')),
  create: (p: { offerId: string; onDate: string; daysBefore: number; channels: Channel[] }) => data<Reminder>(api.post('/reminders', p)),
  remove: (id: string) => body(api.delete(`/reminders/${id}`))
}

export const notifications = {
  status: () => data<{ channels: Record<Channel, boolean>; phone: string; devices: number; phoneVerified: boolean; notify: Account['notify'] }>(api.get('/notifications')),
  pushKey: () => data<{ key: string }>(api.get('/notifications/push')).then(r => r.key),
  addDevice: (sub: PushSubscriptionJSON) => data<{ devices: number }>(api.post('/notifications/push', sub)),
  removeDevice: (endpoint: string) => body(api.delete('/notifications/push', { data: { endpoint } })),
  startPhone: (phone: string, channel: Channel) => body(api.post('/notifications/phone', { phone, channel })),
  verifyPhone: (code: string) => body(api.post('/notifications/phone/verify', { code })),
  removePhone: () => body(api.delete('/notifications/phone')),
  test: (channel: Channel) => body(api.post('/notifications/test', { channel }))
}

export interface SavingEntry { _id: string; date: string; merchant: string; cardLabel: string; spent: number; saved: number }
export const savings = {
  list: () => data<{ items: SavingEntry[]; total: number; thisMonth: number; months: { month: string; saved: number }[] }>(api.get('/savings')),
  create: (p: Omit<SavingEntry, '_id'>) => data<SavingEntry>(api.post('/savings', p)),
  remove: (id: string) => body(api.delete(`/savings/${id}`))
}

export interface Tracker { _id: string; name: string; label?: string; baseUrl: string; keywords: string[]; maxPrice: number | null; active: boolean }
export interface TrackerStats { _id: string; label: string; baseUrl: string; maxPrice: number | null; active: boolean; productCount: number; lowestPrice: number | null; avgPrice: number | null; lastRunAt?: string; lastError?: string }
export interface Product { _id: string; title: string; url?: string; image?: string; currentPrice: number; lastPrice: number; trend: 'UP' | 'DOWN' | 'SAME' }
export const trackers = {
  stats: () => data<TrackerStats[]>(api.get('/categories/stats')),
  get: (id: string) => data<Tracker>(api.get(`/trackers/${id}`)),
  create: (p: Partial<Tracker>) => data<Tracker>(api.post('/trackers', p)),
  update: (id: string, p: Partial<Tracker>) => data<Tracker>(api.put(`/trackers/${id}`, p)),
  remove: (id: string) => body(api.delete(`/trackers/${id}`)),
  products: (id: string) => data<Product[]>(api.get(`/products/${id}`)),
  history: (productId: string) => data<{ date: string; price: number }[]>(api.get(`/products/history/${productId}`)),
  scrape: () => body<{ summary: { category: string; scraped?: number; alerts?: number; error?: string }[] }>(api.post('/products/scrape', {}, { timeout: 180000 }))
}

export interface PriceAlert { _id: string; type: 'drop' | 'below_threshold'; productTitle: string; productUrl?: string; oldPrice?: number; newPrice: number; createdAt: string; read: boolean }
export const alerts = {
  list: (unread = false) => data<PriceAlert[]>(api.get('/alerts', { params: unread ? { unread: true } : {} })),
  read: (id: string) => body(api.post(`/alerts/${id}/read`)),
  readAll: () => body(api.post('/alerts/mark-all-read'))
}

export interface BankSource { id: string; name: string; bankId: string; url: string; supported: boolean; reason: string | null; live: number; manual: number; okAt: string | null; last: { status: 'ok' | 'partial' | 'suspect' | 'blocked' | 'error'; count: number; added: number; removed: number; message: string; ms: number; createdAt: string } | null }
export interface AdminUser { _id: string; name?: string; email: string; role: 'user' | 'admin'; createdAt: string }
export const admin = {
  sources: () => body<{ data: BankSource[]; running: boolean }>(api.get('/admin/bank-sources')),
  runSource: (id: string) => body(api.post(`/admin/bank-sources/${id}/run`)),
  runAll: () => body(api.post('/admin/scrape')),
  manualOffers: () => data<Offer[]>(api.get('/admin/offers', { params: { source: 'manual' } })),
  createOffer: (p: Record<string, unknown>) => data<Offer>(api.post('/admin/offers', p)),
  deleteOffer: (id: string) => body(api.delete(`/admin/offers/${id}`)),
  users: () => data<AdminUser[]>(api.get('/admin/users')),
  updateUser: (id: string, p: Record<string, unknown>) => body(api.put(`/admin/users/${id}`, p)),
  resetPassword: (id: string) => body(api.post(`/admin/users/${id}/reset-password`)),
  deleteUser: (id: string) => body(api.delete(`/admin/users/${id}`)),
  endpoints: () => data<{ group: string; method: string; path: string; purpose: string }[]>(api.get('/admin/endpoints'))
}
