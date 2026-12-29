import { useApi } from '@/components/hooks';

/** Whether a website has recorded anything yet. Undefined while loading. */
export function useFirstVisit(websiteId: string, options: { poll?: boolean; enabled?: boolean }) {
  const { get, useQuery } = useApi();
  const { data } = useQuery<{ endDate?: string } | null>({
    queryKey: ['first-visit', websiteId],
    queryFn: () => get(`/websites/${websiteId}/daterange`),
    enabled: options.enabled ?? true,
    refetchInterval: query => (options.poll && !query.state.data?.endDate ? 5000 : false),
  });

  return data === undefined ? undefined : !!data?.endDate;
}
