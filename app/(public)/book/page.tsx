'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Container, Typography, Grid, Card, CardContent, TextField,
  Button, Chip, CircularProgress, Alert, Divider, Paper, Stack,
  IconButton, Tooltip, LinearProgress
} from '@mui/material'
import {
  CalendarToday, AccessTime, Person, Email, Phone, Notes,
  ChevronLeft, ChevronRight, CheckCircle, ArrowForward
} from '@mui/icons-material'
import { format, addDays, startOfDay, isSameDay, parseISO, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isBefore } from 'date-fns'

const ORG_ID = process.env.NEXT_PUBLIC_ORGANIZATION_ID || ''

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December']

type Step = 'date' | 'time' | 'info' | 'confirm'

interface TimeSlot {
  start: string
  end: string
}

interface BookingForm {
  name: string
  email: string
  phone: string
  notes: string
}

export default function BookingPage() {
  const [step, setStep] = useState<Step>('date')
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [form, setForm] = useState<BookingForm>({ name: '', email: '', phone: '', notes: '' })
  const [submitting, setSubmitting] = useState(false)
  const [booking, setBooking] = useState<any>(null)
  const [error, setError] = useState('')

  const today = startOfDay(new Date())
  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth)
  })

  const fetchSlots = useCallback(async (date: Date) => {
    setLoadingSlots(true)
    setSlots([])
    try {
      const dateStr = format(date, 'yyyy-MM-dd')
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const res = await fetch(`/api/slots?organizationId=${ORG_ID}&date=${dateStr}&timezone=${tz}`)
      const data = await res.json()
      setSlots(data.slots || [])
    } catch {
      setSlots([])
    } finally {
      setLoadingSlots(false)
    }
  }, [])

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date)
    setSelectedSlot(null)
    fetchSlots(date)
    setStep('time')
  }

  const handleSlotSelect = (slot: TimeSlot) => {
    setSelectedSlot(slot)
    setStep('info')
  }

  const handleSubmit = async () => {
    if (!selectedSlot || !selectedDate) return
    setSubmitting(true)
    setError('')
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: ORG_ID,
          customerName: form.name,
          customerEmail: form.email,
          customerPhone: form.phone,
          notes: form.notes,
          startTime: selectedSlot.start,
          endTime: selectedSlot.end,
          timezone: tz
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Booking failed')
      setBooking(data.booking)
      setStep('confirm')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const stepProgress = { date: 25, time: 50, info: 75, confirm: 100 }

  return (
    <Box sx={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #0d1117 50%, #0a0a0a 100%)',
      pt: { xs: 4, md: 8 },
      pb: 8
    }}>
      {/* Subtle grid bg */}
      <Box sx={{
        position: 'fixed', inset: 0, zIndex: 0,
        backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(110,231,183,0.05) 1px, transparent 0)',
        backgroundSize: '40px 40px',
        pointerEvents: 'none'
      }} />

      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Typography variant="overline" sx={{ color: 'primary.main', letterSpacing: 4, fontSize: '0.7rem' }}>
            SCHEDULE A CALL
          </Typography>
          <Typography variant="h3" sx={{ mt: 1, mb: 2, fontWeight: 700, letterSpacing: '-0.03em' }}>
            Book time with our team
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', maxWidth: 400, mx: 'auto' }}>
            Choose a time that works for you and we'll reach out to confirm.
          </Typography>
        </Box>

        {/* Progress */}
        {step !== 'confirm' && (
          <Box sx={{ mb: 4 }}>
            <LinearProgress
              variant="determinate"
              value={stepProgress[step]}
              sx={{
                height: 2,
                borderRadius: 1,
                bgcolor: 'rgba(255,255,255,0.06)',
                '& .MuiLinearProgress-bar': { bgcolor: 'primary.main', borderRadius: 1 }
              }}
            />
            <Stack direction="row" justifyContent="space-between" mt={1}>
              {(['date', 'time', 'info'] as Step[]).map((s, i) => (
                <Typography key={s} variant="caption" sx={{
                  color: step === s ? 'primary.main' : (stepProgress[step] > (i + 1) * 25 ? 'text.primary' : 'text.secondary')
                }}>
                  {s === 'date' ? 'Pick Date' : s === 'time' ? 'Choose Time' : 'Your Details'}
                </Typography>
              ))}
            </Stack>
          </Box>
        )}

        {/* Step: Date Selection */}
        {step === 'date' && (
          <Card sx={{ overflow: 'hidden' }}>
            <CardContent sx={{ p: 0 }}>
              {/* Month nav */}
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <IconButton onClick={() => setCurrentMonth(m => subMonths(m, 1))} disabled={isBefore(endOfMonth(currentMonth), today)}>
                  <ChevronLeft />
                </IconButton>
                <Typography variant="h6" fontWeight={600}>
                  {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                </Typography>
                <IconButton onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
                  <ChevronRight />
                </IconButton>
              </Box>

              <Box sx={{ p: 3 }}>
                {/* Day headers */}
                <Grid container sx={{ mb: 1 }}>
                  {DAYS.map(d => (
                    <Grid item key={d} xs={12 / 7}>
                      <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: 'text.secondary', fontWeight: 600, mb: 1 }}>
                        {d}
                      </Typography>
                    </Grid>
                  ))}
                </Grid>

                {/* Calendar grid */}
                <Grid container>
                  {/* Offset for month start */}
                  {Array.from({ length: getDay(startOfMonth(currentMonth)) }).map((_, i) => (
                    <Grid item key={`empty-${i}`} xs={12 / 7} />
                  ))}
                  {daysInMonth.map(day => {
                    const isPast = isBefore(day, today)
                    const isSelected = selectedDate && isSameDay(day, selectedDate)
                    const isToday = isSameDay(day, today)
                    const isWeekend = getDay(day) === 0 || getDay(day) === 6

                    return (
                      <Grid item key={day.toISOString()} xs={12 / 7} sx={{ p: 0.5 }}>
                        <Box
                          onClick={() => !isPast && !isWeekend && handleDateSelect(day)}
                          sx={{
                            width: '100%',
                            aspectRatio: '1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '50%',
                            cursor: isPast || isWeekend ? 'default' : 'pointer',
                            bgcolor: isSelected ? 'primary.main' : 'transparent',
                            color: isSelected ? 'primary.contrastText' : isPast || isWeekend ? 'rgba(255,255,255,0.2)' : isToday ? 'primary.main' : 'text.primary',
                            border: isToday && !isSelected ? '1px solid' : 'none',
                            borderColor: 'primary.main',
                            fontWeight: isToday || isSelected ? 700 : 400,
                            fontSize: '0.875rem',
                            transition: 'all 0.15s',
                            '&:hover': !isPast && !isWeekend ? {
                              bgcolor: isSelected ? 'primary.main' : 'rgba(110,231,183,0.1)',
                              transform: 'scale(1.1)'
                            } : {}
                          }}
                        >
                          {format(day, 'd')}
                        </Box>
                      </Grid>
                    )
                  })}
                </Grid>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Step: Time Selection */}
        {step === 'time' && selectedDate && (
          <Box>
            <Button
              startIcon={<ChevronLeft />}
              onClick={() => setStep('date')}
              sx={{ mb: 3, color: 'text.secondary' }}
            >
              {format(selectedDate, 'EEEE, MMMM d')}
            </Button>

            {loadingSlots ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <CircularProgress size={40} />
                <Typography sx={{ mt: 2, color: 'text.secondary' }}>Loading available times...</Typography>
              </Box>
            ) : slots.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: 2 }}>
                No available times on this date. Please select another day.
                <Button onClick={() => setStep('date')} sx={{ ml: 2 }} size="small">Go back</Button>
              </Alert>
            ) : (
              <Card>
                <CardContent>
                  <Typography variant="h6" fontWeight={600} mb={3}>
                    Available Times · {format(selectedDate, 'EEEE, MMM d')}
                  </Typography>
                  <Grid container spacing={1.5}>
                    {slots.map(slot => {
                      const timeStr = new Date(slot.start).toLocaleTimeString('en-US', {
                        hour: '2-digit', minute: '2-digit'
                      })
                      return (
                        <Grid item xs={6} sm={4} md={3} key={slot.start}>
                          <Button
                            fullWidth
                            variant="outlined"
                            onClick={() => handleSlotSelect(slot)}
                            sx={{
                              py: 1.5,
                              borderColor: 'rgba(255,255,255,0.12)',
                              color: 'text.primary',
                              '&:hover': {
                                borderColor: 'primary.main',
                                bgcolor: 'rgba(110,231,183,0.08)',
                                color: 'primary.main'
                              }
                            }}
                          >
                            {timeStr}
                          </Button>
                        </Grid>
                      )
                    })}
                  </Grid>
                </CardContent>
              </Card>
            )}
          </Box>
        )}

        {/* Step: Contact Info */}
        {step === 'info' && selectedSlot && (
          <Box>
            {/* Selected slot summary */}
            <Card sx={{ mb: 3, bgcolor: 'rgba(110,231,183,0.05)', border: '1px solid rgba(110,231,183,0.2)' }}>
              <CardContent sx={{ py: 2 }}>
                <Stack direction="row" spacing={3} alignItems="center" flexWrap="wrap" gap={2}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <CalendarToday sx={{ fontSize: 16, color: 'primary.main' }} />
                    <Typography variant="body2">{format(selectedDate!, 'EEEE, MMMM d, yyyy')}</Typography>
                  </Stack>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <AccessTime sx={{ fontSize: 16, color: 'primary.main' }} />
                    <Typography variant="body2">
                      {new Date(selectedSlot.start).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      {' – '}
                      {new Date(selectedSlot.end).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </Typography>
                  </Stack>
                  <Button size="small" onClick={() => setStep('time')} sx={{ color: 'text.secondary', ml: 'auto' }}>
                    Change
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: 4 }}>
                <Typography variant="h6" fontWeight={600} mb={3}>Your Details</Typography>
                {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

                <Stack spacing={2.5}>
                  <TextField
                    fullWidth
                    label="Full Name"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    InputProps={{ startAdornment: <Person sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} /> }}
                    required
                  />
                  <TextField
                    fullWidth
                    label="Email Address"
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    InputProps={{ startAdornment: <Email sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} /> }}
                    required
                  />
                  <TextField
                    fullWidth
                    label="Phone Number"
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    InputProps={{ startAdornment: <Phone sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} /> }}
                  />
                  <TextField
                    fullWidth
                    label="What would you like to discuss? (optional)"
                    multiline
                    rows={3}
                    value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    InputProps={{ startAdornment: <Notes sx={{ mr: 1, mt: 1, color: 'text.secondary', fontSize: 20, alignSelf: 'flex-start' }} /> }}
                  />

                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    onClick={handleSubmit}
                    disabled={!form.name || !form.email || submitting}
                    endIcon={submitting ? <CircularProgress size={18} /> : <ArrowForward />}
                    sx={{ py: 1.75, fontSize: '1rem', mt: 1 }}
                  >
                    {submitting ? 'Booking...' : 'Confirm Booking'}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Box>
        )}

        {/* Step: Confirmation */}
        {step === 'confirm' && booking && (
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{
              width: 80, height: 80,
              borderRadius: '50%',
              bgcolor: 'rgba(110,231,183,0.1)',
              border: '2px solid',
              borderColor: 'primary.main',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              mx: 'auto', mb: 4
            }}>
              <CheckCircle sx={{ fontSize: 40, color: 'primary.main' }} />
            </Box>

            <Typography variant="h4" fontWeight={700} mb={1}>You're booked!</Typography>
            <Typography variant="body1" color="text.secondary" mb={5}>
              A confirmation has been sent to <strong>{booking.customerEmail}</strong>
            </Typography>

            <Card sx={{ textAlign: 'left', maxWidth: 480, mx: 'auto' }}>
              <CardContent sx={{ p: 4 }}>
                <Typography variant="overline" color="primary.main" sx={{ letterSpacing: 2, fontSize: '0.65rem' }}>
                  BOOKING DETAILS
                </Typography>
                <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.06)' }} />

                <Stack spacing={2.5}>
                  {[
                    { icon: <CalendarToday />, label: 'Date', value: format(new Date(booking.startTime), 'EEEE, MMMM d, yyyy') },
                    { icon: <AccessTime />, label: 'Time', value: `${new Date(booking.startTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} – ${new Date(booking.endTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}` },
                    { icon: <Person />, label: 'With', value: booking.assignedUser?.name || 'Sales Team' }
                  ].map(item => (
                    <Stack key={item.label} direction="row" spacing={2} alignItems="center">
                      <Box sx={{ color: 'primary.main', display: 'flex' }}>
                        {item.icon}
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">{item.label}</Typography>
                        <Typography variant="body2" fontWeight={500}>{item.value}</Typography>
                      </Box>
                    </Stack>
                  ))}
                </Stack>

                <Button
                  fullWidth
                  variant="outlined"
                  sx={{ mt: 4 }}
                  onClick={() => {
                    setStep('date')
                    setSelectedDate(null)
                    setSelectedSlot(null)
                    setBooking(null)
                    setForm({ name: '', email: '', phone: '', notes: '' })
                  }}
                >
                  Book Another Call
                </Button>
              </CardContent>
            </Card>
          </Box>
        )}
      </Container>
    </Box>
  )
}
