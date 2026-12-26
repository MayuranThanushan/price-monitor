export type Network = 'visa' | 'mastercard' | 'amex' | 'jcb' | 'unionpay' | 'lankapay'
export type CardType = 'credit' | 'debit'
export type Channel = 'push' | 'email' | 'sms' | 'whatsapp'

export interface UserCard { _id: string; bankId: string; type: CardType; network: Network; tier: string; nickname: string }
export interface Bank { id: string; name: string; short: string; color: string; types: CardType[]; networks: Network[]; url: string; reason?: string; automatic: boolean; offers: number }
export interface Catalog { banks: Bank[]; tiers: string[]; categories: Record<string, string> }
export interface OfferCardMatch { id: string; certainty: 'yes' | 'check'; note?: string }

export interface Offer {
  _id: string; source: string; bankId: string; bank: string; merchant: string; title: string; description: string; location: string; category: string
  cardTypes: CardType[]; networks: Network[]; tiers: string[]
  discountType: 'percent' | 'amount' | 'cashback' | 'bogo' | 'installment' | 'other'; discountValue: number | null; upTo: boolean; installmentMonths: number | null
  minSpend: number | null; maxDiscount: number | null; maxBill: number | null
  validFrom: string | null; validTo: string | null; validDates: string[]; weekdays: number[]; monthDays: number[]
  image: string | null; logo: string | null; sourceUrl: string | null; firstSeenAt: string
  bestDate: string | null; usableToday: boolean; daysLeft: number | null; cards: OfferCardMatch[]
  saving: number | null; approximate: boolean; note: string | null; saved: boolean
}
export interface Reminder { _id: string; offerId: Pick<Offer, '_id' | 'merchant' | 'title' | 'bank' | 'bankId' | 'validTo'>; onDate: string; sendAt: string; channels: Channel[]; status: 'pending' | 'sending' | 'sent' | 'failed' | 'missed'; results: { channel: Channel; ok: boolean; error?: string }[] }
export interface OfferDetail extends Offer { terms: string; reminders: Reminder[]; alsoAtShop: number }
export interface Account { id: string; name?: string; email: string; role: 'user' | 'admin'; phone: string; phoneVerified: boolean; devices: number; cards: UserCard[]; notify: { channels: Channel[]; hour: number; digest: 'off' | 'daily' | 'weekly' } }
