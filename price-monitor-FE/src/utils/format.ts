import type { Channel, Network, Offer, UserCard } from '../types'

export const rs = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-US')}`
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const utc = (s: string) => new Date(`${s}T00:00:00Z`)
export const addDays = (s: string, n: number) => new Date(utc(s).getTime() + n * 86400000).toISOString().slice(0, 10)
const fmt = (s: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(utc(s))
export const day = (s: string) => fmt(s, { day: 'numeric', month: 'short', ...(s.slice(0, 4) !== today().slice(0, 4) ? { year: 'numeric' } : {}) })
export const longDay = (s: string) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' })
export const shortDay = (s: string) => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' })
export const monthName = (m: string) => fmt(`${m}-01`, { month: 'long', year: 'numeric' })
export const whenLabel = (s: string) => (s === today() ? 'Today' : s === addDays(today(), 1) ? 'Tomorrow' : shortDay(s))

export const NETWORK: Record<Network, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', jcb: 'JCB', unionpay: 'UnionPay', lankapay: 'LankaPay' }
export const CHANNEL: Record<Channel, string> = { push: 'Phone notification', email: 'Email', sms: 'SMS', whatsapp: 'WhatsApp' }
export const cap = (s: string) => s.replace(/(^|\s)\w/g, c => c.toUpperCase())
export const cardName = (c: UserCard, bank?: string) => c.nickname || [bank, cap(c.tier), NETWORK[c.network], c.type].filter(Boolean).join(' ')

type Deal = Pick<Offer, 'discountType' | 'discountValue' | 'upTo' | 'installmentMonths'>
export function dealLabel(o: Deal): { pre: string; big: string; small: string; text: string } {
  const make = (big: string, small: string, pre = o.upTo ? 'Up to' : '') => ({ pre, big, small, text: `${pre} ${big} ${small}`.trim() })
  if (o.discountType === 'percent') return make(`${o.discountValue}%`, 'off')
  if (o.discountType === 'cashback') return make(`${o.discountValue}%`, 'cashback')
  if (o.discountType === 'amount') return make(rs(o.discountValue || 0), 'off')
  if (o.discountType === 'bogo') return make('2 for 1', 'deal', '')
  if (o.discountType === 'installment') return make(`${o.installmentMonths} mo`, 'instalments', '')
  return make('Offer', 'see details', '')
}

export const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 || n % 1000 === 0 ? 0 : 1)}k` : String(Math.round(n)))
export const dealShort = (o: Deal) => o.discountType === 'percent' || o.discountType === 'cashback' ? `${o.discountValue}%` : o.discountType === 'amount' ? short(o.discountValue || 0) : o.discountType === 'bogo' ? '2for1' : o.discountType === 'installment' ? `${o.installmentMonths}mo` : 'Yes'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export function validity(o: Offer): string {
  const special = o.validDates.length ? o.validDates.filter(d => d >= today()).slice(0, 4).map(day).join(', ')
    : o.weekdays.length ? [...o.weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DAYS[d]).join(', ')
      : o.monthDays.length ? `Day ${o.monthDays[0]} to ${o.monthDays[o.monthDays.length - 1]} of each month` : ''
  if (o.validDates.length) return `Only on ${special}`
  const until = o.validTo ? `until ${day(o.validTo)}` : ''
  if (special) return `${special}${until ? `, ${until}` : ''}`
  if (o.validFrom && o.validFrom > today()) return `From ${day(o.validFrom)}${o.validTo ? ` to ${day(o.validTo)}` : ''}`
  return until ? `U${until.slice(1)}` : 'End date not stated'
}
