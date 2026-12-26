import { useLocalSearchParams } from 'expo-router'

import { JoinCommunityScreen, useLostCommunity } from '@/features/community'

export default function Join() {
  const { recover } = useLocalSearchParams<{ recover?: string }>()
  const { lost } = useLostCommunity()

  return <JoinCommunityScreen prefill={recover && lost ? lost : undefined} />
}
