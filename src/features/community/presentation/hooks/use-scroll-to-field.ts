import { useRef } from 'react'
import type { LayoutChangeEvent, ScrollView } from 'react-native'

export function useScrollToField<Field extends string>() {
  const scrollRef = useRef<ScrollView>(null)
  const offsets = useRef<Partial<Record<Field, number>>>({})

  const trackField = (field: Field) => (event: LayoutChangeEvent) => {
    offsets.current[field] = event.nativeEvent.layout.y
  }

  const scrollToField = (field: Field) => {
    scrollRef.current?.scrollTo({ y: offsets.current[field] ?? 0, animated: true })
  }

  return { scrollRef, trackField, scrollToField }
}
