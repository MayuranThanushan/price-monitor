import { useQuery } from '@tanstack/react-query'
import { admin } from '../../api'
import { baseURL } from '../../api/axiosClient'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import { ErrorState, Skeleton } from '../../components/ui/StateBlock'

export default function ApiDocs() {
  const { data, isLoading, isError, error, refetch } = useQuery(['endpoints'], admin.endpoints)
  return (
    <PageContainer title='API' description={<>Base address <code className='rounded bg-gray-200 px-1.5 py-0.5 text-xs'>{baseURL}</code>. Send your token as <code className='rounded bg-gray-200 px-1.5 py-0.5 text-xs'>Authorization: Bearer</code>.</>}>
      {isLoading && <Skeleton />}
      {isError && <ErrorState error={error} retry={refetch} />}
      <div className='space-y-8'>{[...new Set(data?.map(e => e.group))].map(g => <SectionClean key={g} title={g}><div tabIndex={0} role='region' aria-label={`${g} addresses`} className='panel overflow-x-auto'><table className='w-full text-left text-sm'><tbody className='divide-y divide-gray-100'>{data!.filter(e => e.group === g).map(e => <tr key={e.method + e.path}><td className='w-20 px-4 py-2 text-xs font-bold'>{e.method}</td><td className='whitespace-nowrap px-2 py-2 font-mono text-xs'>{e.path}</td><td className='min-w-[220px] px-4 py-2 text-gray-700'>{e.purpose}</td></tr>)}</tbody></table></div></SectionClean>)}</div>
    </PageContainer>
  )
}
