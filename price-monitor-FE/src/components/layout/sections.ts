export const SECTIONS = {
  plan: [['/calendar', 'Calendar'], ['/reminders', 'Reminders']],
  wallet: [['/cards', 'Cards'], ['/savings', 'Savings']],
  prices: [['/trackers', 'Watched pages'], ['/alerts', 'Price drops']]
} satisfies Record<string, [string, string][]>
