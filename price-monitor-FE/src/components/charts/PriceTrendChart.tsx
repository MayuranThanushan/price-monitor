import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { rs } from '../../utils/format'

export interface PricePoint { date: string; price: number }

export default function PriceTrendChart({ data, height = 220 }: { data: PricePoint[]; height?: number }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width='100%' height='100%'>
        <LineChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke='rgb(var(--line))' />
          <XAxis dataKey='date' tick={{ fontSize: 12, fill: 'rgb(var(--muted))' }} stroke='rgb(var(--line))' minTickGap={24} />
          <YAxis width={56} domain={['auto', 'auto']} tick={{ fontSize: 12, fill: 'rgb(var(--muted))' }} stroke='rgb(var(--line))' tickFormatter={v => Number(v).toLocaleString('en-US')} />
          <Tooltip cursor={{ stroke: 'rgb(var(--muted))' }} contentStyle={{ fontSize: 12, borderRadius: 12, background: 'rgb(var(--surface))', borderColor: 'rgb(var(--line))', color: 'rgb(var(--ink))' }} itemStyle={{ color: 'rgb(var(--ink))' }} formatter={v => [rs(Number(v)), 'Price']} />
          <Line type='linear' dataKey='price' stroke='rgb(var(--accent))' strokeWidth={2} dot={data.length < 2 ? { r: 4 } : false} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
