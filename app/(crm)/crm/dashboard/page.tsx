'use client'
import { useState, useEffect } from 'react'
import {
  Box, Grid, Card, CardContent, Typography, Chip, Stack,
  Avatar, Table, TableBody, TableCell, TableHead, TableRow,
  Paper, Skeleton, Divider
} from '@mui/material'
import {
  EventNote, CheckCircle, Cancel, TrendingUp, AccessTime, Today
} from '@mui/icons-material'
import { format, isToday, isFuture, isPast, startOfDay, endOfDay } from 'date-fns'
import { useAuth } from '../layout'

const statusColors: Record<string, 'success' | 'error' | 'warning' | 'default'> = {
  CONFIRMED: 'success',
  CANCELLED: 'error',
  PENDING: 'warning',
  COMPLETED: 'default'
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/bookings?limit=100')
      .then(r => r.json())
      .then(d => setBookings(d.bookings || []))
      .finally(() => setLoading(false))
  }, [])

  const todayBookings = bookings.filter(b => isToday(new Date(b.startTime)) && b.status !== 'CANCELLED')
  const upcomingBookings = bookings.filter(b => isFuture(new Date(b.startTime)) && b.status === 'CONFIRMED')
  const totalConfirmed = bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED').length
  const cancelled = bookings.filter(b => b.status === 'CANCELLED').length

  const stats = [
    { label: "Today's Calls", value: todayBookings.length, icon: <Today />, color: '#6ee7b7' },
    { label: 'Upcoming', value: upcomingBookings.length, icon: <TrendingUp />, color: '#60a5fa' },
    { label: 'Total Confirmed', value: totalConfirmed, icon: <CheckCircle />, color: '#a78bfa' },
    { label: 'Cancelled', value: cancelled, icon: <Cancel />, color: '#f87171' }
  ]

  const nextBookings = upcomingBookings.slice(0, 8)

  return (
    <Box>
      <Box mb={4}>
        <Typography variant="h4" fontWeight={700}>
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name.split(' ')[0]} 👋
        </Typography>
        <Typography color="text.secondary" mt={0.5}>
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </Typography>
      </Box>

      {/* Stats */}
      <Grid container spacing={2.5} mb={4}>
        {stats.map(stat => (
          <Grid item xs={12} sm={6} md={3} key={stat.label}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="body2" color="text.secondary" mb={1}>{stat.label}</Typography>
                    <Typography variant="h3" fontWeight={700}>
                      {loading ? <Skeleton width={60} /> : stat.value}
                    </Typography>
                  </Box>
                  <Box sx={{
                    width: 44, height: 44, borderRadius: 2,
                    bgcolor: `${stat.color}1A`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: stat.color
                  }}>
                    {stat.icon}
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {/* Today's Schedule */}
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} mb={2.5}>
                Today's Schedule
              </Typography>
              {loading ? (
                <Stack spacing={2}>{[1,2,3].map(i => <Skeleton key={i} height={72} variant="rectangular" sx={{ borderRadius: 2 }} />)}</Stack>
              ) : todayBookings.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                  <EventNote sx={{ fontSize: 48, mb: 1, opacity: 0.3 }} />
                  <Typography variant="body2">No calls scheduled today</Typography>
                </Box>
              ) : (
                <Stack spacing={1.5}>
                  {todayBookings.map(b => (
                    <Box key={b.id} sx={{
                      p: 2, borderRadius: 2,
                      bgcolor: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.06)'
                    }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Box>
                          <Typography variant="body2" fontWeight={600}>{b.customerName}</Typography>
                          <Stack direction="row" spacing={1} alignItems="center" mt={0.5}>
                            <AccessTime sx={{ fontSize: 12, color: 'primary.main' }} />
                            <Typography variant="caption" color="text.secondary">
                              {format(new Date(b.startTime), 'h:mm a')} – {format(new Date(b.endTime), 'h:mm a')}
                            </Typography>
                          </Stack>
                        </Box>
                        <Chip label={b.assignedUser?.name?.split(' ')[0]} size="small" variant="outlined" sx={{ borderColor: 'rgba(255,255,255,0.12)', fontSize: '0.7rem' }} />
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Upcoming bookings table */}
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} mb={2.5}>Upcoming Bookings</Typography>
              <Paper variant="outlined" sx={{ borderColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ '& .MuiTableCell-root': { borderColor: 'rgba(255,255,255,0.06)', color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 } }}>
                      <TableCell>Customer</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Time</TableCell>
                      <TableCell>Assigned To</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading ? (
                      [1,2,3,4,5].map(i => (
                        <TableRow key={i}>
                          {[1,2,3,4,5].map(j => <TableCell key={j}><Skeleton /></TableCell>)}
                        </TableRow>
                      ))
                    ) : nextBookings.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} sx={{ textAlign: 'center', py: 4, color: 'text.secondary', border: 'none' }}>
                          No upcoming bookings
                        </TableCell>
                      </TableRow>
                    ) : nextBookings.map(b => (
                      <TableRow key={b.id} sx={{ '& .MuiTableCell-root': { borderColor: 'rgba(255,255,255,0.04)' } }}>
                        <TableCell>
                          <Box>
                            <Typography variant="body2" fontWeight={500}>{b.customerName}</Typography>
                            <Typography variant="caption" color="text.secondary">{b.customerEmail}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell><Typography variant="body2">{format(new Date(b.startTime), 'MMM d')}</Typography></TableCell>
                        <TableCell><Typography variant="body2">{format(new Date(b.startTime), 'h:mm a')}</Typography></TableCell>
                        <TableCell>
                          <Typography variant="body2">{b.assignedUser?.name || '-'}</Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={b.status} size="small" color={statusColors[b.status]} sx={{ fontSize: '0.65rem' }} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Paper>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
