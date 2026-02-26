'use client'
import { useState, useEffect } from 'react'
import {
  Box, Card, CardContent, Typography, Stack, Switch, TextField,
  Button, Grid, Alert, Chip, Divider, CircularProgress, Paper,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton
} from '@mui/material'
import { Save, Add, Delete, AccessTime } from '@mui/icons-material'
import { format } from 'date-fns'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Toronto', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Asia/Dubai', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney', 'UTC'
]

interface AvailabilityDay {
  dayOfWeek: number
  startTime: string
  endTime: string
  isActive: boolean
  timezone: string
}

interface BlockedSlot {
  id: string
  startTime: string
  endTime: string
  reason: string
}

const DEFAULT_SCHEDULE: AvailabilityDay[] = DAYS.map((_, i) => ({
  dayOfWeek: i,
  startTime: '09:00',
  endTime: '17:00',
  isActive: i >= 1 && i <= 5, // Mon-Fri
  timezone: 'America/New_York'
}))

export default function AvailabilityPage() {
  const [schedule, setSchedule] = useState<AvailabilityDay[]>(DEFAULT_SCHEDULE)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([])
  const [blockDialog, setBlockDialog] = useState(false)
  const [blockForm, setBlockForm] = useState({ startTime: '', endTime: '', reason: '' })
  const [blockLoading, setBlockLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/availability').then(r => r.json()),
      fetch('/api/blocked-slots').then(r => r.json())
    ]).then(([avail, blocked]) => {
      if (avail?.length > 0) {
        const updated = DEFAULT_SCHEDULE.map(d => {
          const found = avail.find((a: any) => a.dayOfWeek === d.dayOfWeek)
          return found ? { ...d, ...found } : d
        })
        setSchedule(updated)
      }
      setBlockedSlots(blocked || [])
    }).finally(() => setLoading(false))
  }, [])

  const updateDay = (dayOfWeek: number, field: keyof AvailabilityDay, value: any) => {
    setSchedule(s => s.map(d => d.dayOfWeek === dayOfWeek ? { ...d, [field]: value } : d))
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/availability', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedules: schedule })
      })
      if (!res.ok) throw new Error('Failed to save')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleBlockSlot = async () => {
    setBlockLoading(true)
    try {
      const res = await fetch('/api/blocked-slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blockForm)
      })
      const data = await res.json()
      setBlockedSlots(s => [...s, data])
      setBlockDialog(false)
      setBlockForm({ startTime: '', endTime: '', reason: '' })
    } finally {
      setBlockLoading(false)
    }
  }

  const handleDeleteBlock = async (id: string) => {
    await fetch(`/api/blocked-slots?id=${id}`, { method: 'DELETE' })
    setBlockedSlots(s => s.filter(b => b.id !== id))
  }

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
      <CircularProgress />
    </Box>
  )

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Availability</Typography>
          <Typography color="text.secondary" mt={0.5}>Set your working hours and block time off</Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <Save />}
          onClick={handleSave}
          disabled={saving}
          sx={{ px: 3 }}
        >
          Save Schedule
        </Button>
      </Stack>

      {success && <Alert severity="success" sx={{ mb: 3 }}>Availability saved successfully!</Alert>}
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {/* Schedule Editor */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight={600} mb={3}>Weekly Schedule</Typography>
          <Stack spacing={2}>
            {schedule.map(day => (
              <Box key={day.dayOfWeek}>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} sm={2}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Switch
                        checked={day.isActive}
                        onChange={e => updateDay(day.dayOfWeek, 'isActive', e.target.checked)}
                        size="small"
                        color="primary"
                      />
                      <Typography
                        variant="body2"
                        fontWeight={500}
                        sx={{ color: day.isActive ? 'text.primary' : 'text.secondary', minWidth: 80 }}
                      >
                        {DAYS[day.dayOfWeek]}
                      </Typography>
                    </Stack>
                  </Grid>
                  {day.isActive ? (
                    <>
                      <Grid item xs={5} sm={3}>
                        <TextField
                          type="time"
                          label="Start"
                          value={day.startTime}
                          onChange={e => updateDay(day.dayOfWeek, 'startTime', e.target.value)}
                          size="small"
                          fullWidth
                          InputLabelProps={{ shrink: true }}
                        />
                      </Grid>
                      <Grid item xs={5} sm={3}>
                        <TextField
                          type="time"
                          label="End"
                          value={day.endTime}
                          onChange={e => updateDay(day.dayOfWeek, 'endTime', e.target.value)}
                          size="small"
                          fullWidth
                          InputLabelProps={{ shrink: true }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          select
                          label="Timezone"
                          value={day.timezone}
                          onChange={e => updateDay(day.dayOfWeek, 'timezone', e.target.value)}
                          size="small"
                          fullWidth
                          SelectProps={{ native: true }}
                        >
                          {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                        </TextField>
                      </Grid>
                    </>
                  ) : (
                    <Grid item xs>
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        Unavailable
                      </Typography>
                    </Grid>
                  )}
                </Grid>
                {day.dayOfWeek < 6 && <Divider sx={{ mt: 2, borderColor: 'rgba(255,255,255,0.04)' }} />}
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* Blocked Slots */}
      <Card>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
            <Box>
              <Typography variant="h6" fontWeight={600}>Blocked Times</Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                Block specific times when you're unavailable
              </Typography>
            </Box>
            <Button startIcon={<Add />} variant="outlined" onClick={() => setBlockDialog(true)}>
              Block Time
            </Button>
          </Stack>

          {blockedSlots.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
              <AccessTime sx={{ fontSize: 40, mb: 1, opacity: 0.3 }} />
              <Typography variant="body2">No blocked times</Typography>
            </Box>
          ) : (
            <Stack spacing={1.5}>
              {blockedSlots.map(slot => (
                <Paper key={slot.id} variant="outlined" sx={{
                  p: 2, borderColor: 'rgba(255,255,255,0.06)',
                  display: 'flex', alignItems: 'center', gap: 2
                }}>
                  <AccessTime sx={{ color: 'warning.main', fontSize: 20 }} />
                  <Box flexGrow={1}>
                    <Typography variant="body2" fontWeight={500}>
                      {format(new Date(slot.startTime), 'MMM d, yyyy h:mm a')} – {format(new Date(slot.endTime), 'h:mm a')}
                    </Typography>
                    {slot.reason && (
                      <Typography variant="caption" color="text.secondary">{slot.reason}</Typography>
                    )}
                  </Box>
                  <IconButton size="small" color="error" onClick={() => handleDeleteBlock(slot.id)}>
                    <Delete fontSize="small" />
                  </IconButton>
                </Paper>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Block Dialog */}
      <Dialog open={blockDialog} onClose={() => setBlockDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Block Time</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={1}>
            <TextField
              label="Start Time"
              type="datetime-local"
              value={blockForm.startTime}
              onChange={e => setBlockForm(f => ({ ...f, startTime: e.target.value }))}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="End Time"
              type="datetime-local"
              value={blockForm.endTime}
              onChange={e => setBlockForm(f => ({ ...f, endTime: e.target.value }))}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="Reason (optional)"
              value={blockForm.reason}
              onChange={e => setBlockForm(f => ({ ...f, reason: e.target.value }))}
              fullWidth
              placeholder="e.g., Doctor's appointment, Team meeting..."
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setBlockDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleBlockSlot}
            disabled={!blockForm.startTime || !blockForm.endTime || blockLoading}
          >
            {blockLoading ? 'Saving...' : 'Block Time'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
