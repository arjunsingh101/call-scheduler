'use client'
import { useState, useEffect } from 'react'
import {
  Box, Card, CardContent, Typography, Table, TableBody, TableCell,
  TableHead, TableRow, Paper, Chip, IconButton, TextField, MenuItem,
  Stack, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  Divider, Skeleton, Alert, Tooltip
} from '@mui/material'
import { Search, Cancel, CheckCircle, Visibility, FilterList, Refresh } from '@mui/icons-material'
import { format } from 'date-fns'

const STATUS_OPTIONS = ['ALL', 'CONFIRMED', 'PENDING', 'COMPLETED', 'CANCELLED']
const statusColors: Record<string, any> = {
  CONFIRMED: 'success', CANCELLED: 'error', PENDING: 'warning', COMPLETED: 'default'
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<any>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchBookings = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '200' })
      if (statusFilter !== 'ALL') params.append('status', statusFilter)
      const res = await fetch(`/api/bookings?${params}`)
      const data = await res.json()
      setBookings(data.bookings || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchBookings() }, [statusFilter])

  const filtered = bookings.filter(b =>
    b.customerName.toLowerCase().includes(search.toLowerCase()) ||
    b.customerEmail.toLowerCase().includes(search.toLowerCase())
  )

  const handleCancel = async (id: string) => {
    setActionLoading(true)
    try {
      await fetch(`/api/bookings/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'CANCELLED' }) })
      await fetchBookings()
      setDialogOpen(false)
    } catch {
      setError('Failed to cancel booking')
    } finally {
      setActionLoading(false)
    }
  }

  const handleComplete = async (id: string) => {
    setActionLoading(true)
    try {
      await fetch(`/api/bookings/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'COMPLETED' }) })
      await fetchBookings()
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Bookings</Typography>
          <Typography color="text.secondary" mt={0.5}>{filtered.length} bookings</Typography>
        </Box>
        <Button startIcon={<Refresh />} onClick={fetchBookings} variant="outlined">
          Refresh
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>{error}</Alert>}

      <Card>
        <CardContent>
          {/* Filters */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={3}>
            <TextField
              placeholder="Search customer..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              size="small"
              InputProps={{ startAdornment: <Search sx={{ mr: 1, color: 'text.secondary', fontSize: 18 }} /> }}
              sx={{ flexGrow: 1 }}
            />
            <TextField
              select
              label="Status"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              size="small"
              sx={{ minWidth: 140 }}
              InputProps={{ startAdornment: <FilterList sx={{ mr: 1, color: 'text.secondary', fontSize: 18 }} /> }}
            >
              {STATUS_OPTIONS.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            </TextField>
          </Stack>

          <Paper variant="outlined" sx={{ borderColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
            <Table>
              <TableHead>
                <TableRow sx={{ '& .MuiTableCell-root': { borderColor: 'rgba(255,255,255,0.06)', color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 } }}>
                  <TableCell>Customer</TableCell>
                  <TableCell>Date & Time</TableCell>
                  <TableCell>Assigned To</TableCell>
                  <TableCell>Phone</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <TableCell key={j}><Skeleton height={24} /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} sx={{ textAlign: 'center', py: 6, color: 'text.secondary', border: 'none' }}>
                      No bookings found
                    </TableCell>
                  </TableRow>
                ) : filtered.map(b => (
                  <TableRow key={b.id} sx={{
                    '& .MuiTableCell-root': { borderColor: 'rgba(255,255,255,0.04)' },
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' },
                    cursor: 'pointer'
                  }}>
                    <TableCell>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>{b.customerName}</Typography>
                        <Typography variant="caption" color="text.secondary">{b.customerEmail}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{format(new Date(b.startTime), 'MMM d, yyyy')}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {format(new Date(b.startTime), 'h:mm a')} – {format(new Date(b.endTime), 'h:mm a')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{b.assignedUser?.name || '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">{b.customerPhone || '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={b.status} size="small" color={statusColors[b.status]} sx={{ fontSize: '0.7rem' }} />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="View Details">
                          <IconButton size="small" onClick={() => { setSelected(b); setDialogOpen(true) }}>
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {b.status === 'CONFIRMED' && (
                          <>
                            <Tooltip title="Mark Completed">
                              <IconButton size="small" color="success" onClick={() => handleComplete(b.id)}>
                                <CheckCircle fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Cancel">
                              <IconButton size="small" color="error" onClick={() => { setSelected(b); setDialogOpen(true) }}>
                                <Cancel fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        {selected && (
          <>
            <DialogTitle>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                Booking Details
                <Chip label={selected.status} size="small" color={statusColors[selected.status]} />
              </Stack>
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2.5} mt={1}>
                {[
                  { label: 'Customer', value: selected.customerName },
                  { label: 'Email', value: selected.customerEmail },
                  { label: 'Phone', value: selected.customerPhone || 'Not provided' },
                  { label: 'Date', value: format(new Date(selected.startTime), 'EEEE, MMMM d, yyyy') },
                  { label: 'Time', value: `${format(new Date(selected.startTime), 'h:mm a')} – ${format(new Date(selected.endTime), 'h:mm a')}` },
                  { label: 'Assigned To', value: selected.assignedUser?.name || '—' },
                  { label: 'Notes', value: selected.notes || 'No notes' }
                ].map(item => (
                  <Box key={item.label}>
                    <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1, fontSize: '0.65rem' }}>
                      {item.label}
                    </Typography>
                    <Typography variant="body2" mt={0.5}>{item.value}</Typography>
                    <Divider sx={{ mt: 1.5, borderColor: 'rgba(255,255,255,0.05)' }} />
                  </Box>
                ))}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: 3, pt: 1 }}>
              {selected.status === 'CONFIRMED' && (
                <Button
                  variant="contained"
                  color="error"
                  onClick={() => handleCancel(selected.id)}
                  disabled={actionLoading}
                >
                  Cancel Booking
                </Button>
              )}
              <Button onClick={() => setDialogOpen(false)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  )
}
