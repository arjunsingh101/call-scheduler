'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Typography, Grid, Button, TextField, CircularProgress,
  Stack, Chip, Alert, Divider, IconButton
} from '@mui/material'
import {
  ChevronLeft, ChevronRight, CheckCircle, Person, Email, Phone, ArrowForward
} from '@mui/icons-material'
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isBefore, isSameDay, startOfDay } from 'date-fns'

const DAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

interface BookingWidgetProps {
  organizationId: string
  baseUrl?: string
  primaryColor?: string
  title?: string
}

type WidgetStep = 'date' | 'time' | 'info' | 'confirm'

export function BookingWidget({ organizationId, baseUrl = '', primaryColor = '#6ee7b7', title = 'Book a Call' }: BookingWidgetProps) {
  const [step, setStep] = useState<WidgetStep>('date')
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [slots, setSlots] = useState<any[]>([])
  const [selectedSlot, setSelectedSlot] = useState<any>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [submitting, setSubmitting] = useState(false)
  const [booking, setBooking] = useState<any>(null)
  const [error, setError] = useState('')

  const today = startOfDay(new Date())
  const daysInMonth = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) })

  const fetchSlots = useCallback(async (date: Date) => {
    setLoadingSlots(true)
    try {
      const dateStr = format(date, 'yyyy-MM-dd')
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const res = await fetch(`${baseUrl}/api/slots?organizationId=${organizationId}&date=${dateStr}&timezone=${tz}`)
      const data = await res.json()
      setSlots(data.slots || [])
    } finally {
      setLoadingSlots(false)
    }
  }, [organizationId, baseUrl])

  const handleBook = async () => {
    setSubmitting(true)
    setError('')
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const res = await fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          customerName: form.name,
          customerEmail: form.email,
          customerPhone: form.phone,
          startTime: selectedSlot.start,
          endTime: selectedSlot.end,
          timezone: tz
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setBooking(data.booking)
      setStep('confirm')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const pc = primaryColor

  return (
    <Box sx={{
      fontFamily: '"DM Sans", sans-serif',
      bgcolor: '#111',
      borderRadius: 3,
      border: '1px solid rgba(255,255,255,0.08)',
      overflow: 'hidden',
      maxWidth: 420,
      color: '#f0f0f0'
    }}>
      {/* Header */}
      <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(255,255,255,0.06)', bgcolor: '#0d0d0d' }}>
        <Typography variant="body1" fontWeight={700}>{title}</Typography>
        <Typography variant="caption" sx={{ color: '#888' }}>30 minute call</Typography>
      </Box>

      <Box sx={{ p: 2.5 }}>
        {step === 'date' && (
          <>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <IconButton size="small" onClick={() => setCurrentMonth(m => subMonths(m, 1))} sx={{ color: '#888' }}>
                <ChevronLeft fontSize="small" />
              </IconButton>
              <Typography variant="body2" fontWeight={600}>
                {format(currentMonth, 'MMMM yyyy')}
              </Typography>
              <IconButton size="small" onClick={() => setCurrentMonth(m => addMonths(m, 1))} sx={{ color: '#888' }}>
                <ChevronRight fontSize="small" />
              </IconButton>
            </Stack>

            <Grid container mb={1}>
              {DAYS_SHORT.map((d, i) => (
                <Grid item key={`${d}-${i}`} xs={12/7}>
                  <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: '#555', fontSize: '0.65rem', fontWeight: 600 }}>{d}</Typography>
                </Grid>
              ))}
            </Grid>

            <Grid container>
              {Array.from({ length: getDay(startOfMonth(currentMonth)) }).map((_, i) => (
                <Grid item key={`e-${i}`} xs={12/7} />
              ))}
              {daysInMonth.map(day => {
                const isPast = isBefore(day, today)
                const isSelected = selectedDate && isSameDay(day, selectedDate)
                const isWeekend = getDay(day) === 0 || getDay(day) === 6
                return (
                  <Grid item key={day.toISOString()} xs={12/7} sx={{ p: 0.3 }}>
                    <Box
                      onClick={() => !isPast && !isWeekend && (() => { setSelectedDate(day); fetchSlots(day); setStep('time') })()}
                      sx={{
                        aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        borderRadius: '50%', cursor: isPast || isWeekend ? 'default' : 'pointer',
                        bgcolor: isSelected ? pc : 'transparent',
                        color: isSelected ? '#0a0a0a' : isPast || isWeekend ? '#333' : '#f0f0f0',
                        fontSize: '0.75rem', fontWeight: isSelected ? 700 : 400,
                        transition: 'all 0.15s',
                        '&:hover': !isPast && !isWeekend ? { bgcolor: `${pc}22` } : {}
                      }}
                    >
                      {format(day, 'd')}
                    </Box>
                  </Grid>
                )
              })}
            </Grid>
          </>
        )}

        {step === 'time' && selectedDate && (
          <>
            <Button size="small" startIcon={<ChevronLeft fontSize="small" />}
              onClick={() => setStep('date')} sx={{ color: '#888', mb: 2, fontSize: '0.75rem' }}>
              {format(selectedDate, 'MMM d')}
            </Button>
            {loadingSlots ? (
              <Box sx={{ textAlign: 'center', py: 3 }}><CircularProgress size={28} /></Box>
            ) : slots.length === 0 ? (
              <Alert severity="info" sx={{ fontSize: '0.8rem' }}>No slots available. Try another day.</Alert>
            ) : (
              <Grid container spacing={1}>
                {slots.map(slot => {
                  const t = new Date(slot.start).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                  return (
                    <Grid item xs={6} key={slot.start}>
                      <Button fullWidth variant="outlined" size="small"
                        onClick={() => { setSelectedSlot(slot); setStep('info') }}
                        sx={{
                          fontSize: '0.8rem', borderColor: 'rgba(255,255,255,0.12)',
                          color: '#f0f0f0', borderRadius: 2, py: 1,
                          '&:hover': { borderColor: pc, color: pc }
                        }}>
                        {t}
                      </Button>
                    </Grid>
                  )
                })}
              </Grid>
            )}
          </>
        )}

        {step === 'info' && selectedSlot && (
          <>
            <Box sx={{ p: 1.5, mb: 2, bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 2, fontSize: '0.8rem' }}>
              {format(selectedDate!, 'EEEE, MMM d')} · {new Date(selectedSlot.start).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
              <Button size="small" sx={{ ml: 1, fontSize: '0.7rem', color: '#888' }} onClick={() => setStep('time')}>Change</Button>
            </Box>
            {error && <Alert severity="error" sx={{ mb: 2, fontSize: '0.8rem' }}>{error}</Alert>}
            <Stack spacing={1.5}>
              <TextField size="small" placeholder="Full name" fullWidth value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required
                sx={{ '& input': { fontSize: '0.85rem' } }} />
              <TextField size="small" placeholder="Email" type="email" fullWidth value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required
                sx={{ '& input': { fontSize: '0.85rem' } }} />
              <TextField size="small" placeholder="Phone (optional)" fullWidth value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                sx={{ '& input': { fontSize: '0.85rem' } }} />
              <Button fullWidth variant="contained" onClick={handleBook}
                disabled={!form.name || !form.email || submitting}
                endIcon={submitting ? <CircularProgress size={14} color="inherit" /> : <ArrowForward />}
                sx={{ bgcolor: pc, color: '#0a0a0a', '&:hover': { bgcolor: pc }, fontWeight: 700 }}>
                {submitting ? 'Booking...' : 'Confirm'}
              </Button>
            </Stack>
          </>
        )}

        {step === 'confirm' && booking && (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            <CheckCircle sx={{ fontSize: 40, color: pc, mb: 1 }} />
            <Typography variant="body1" fontWeight={700} mb={0.5}>You're booked!</Typography>
            <Typography variant="caption" sx={{ color: '#888' }}>
              Confirmation sent to {booking.customerEmail}
            </Typography>
          </Box>
        )}
      </Box>

      <Box sx={{ p: 1.5, textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
        <Typography variant="caption" sx={{ color: '#333', fontSize: '0.6rem' }}>
          Powered by CallScheduler
        </Typography>
      </Box>
    </Box>
  )
}
