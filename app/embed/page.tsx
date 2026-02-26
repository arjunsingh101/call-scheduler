'use client'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { BookingWidget } from '@/components/booking/BookingWidget'
import { Box } from '@mui/material'

function EmbedContent() {
  const searchParams = useSearchParams()
  const orgId = searchParams.get('orgId') || ''
  const color = searchParams.get('color') || '#6ee7b7'
  const title = searchParams.get('title') || 'Book a Call'

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', p: 2, bgcolor: 'transparent' }}>
      <BookingWidget organizationId={orgId} primaryColor={color} title={title} />
    </Box>
  )
}

export default function EmbedPage() {
  return (
    <Suspense>
      <EmbedContent />
    </Suspense>
  )
}
