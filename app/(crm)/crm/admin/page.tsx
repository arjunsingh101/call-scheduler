'use client'
import { useState, useEffect } from 'react'
import {
  Box, Card, CardContent, Typography, Stack, Button, TextField,
  Table, TableBody, TableCell, TableHead, TableRow, Paper,
  Dialog, DialogTitle, DialogContent, DialogActions, MenuItem,
  Chip, Tab, Tabs, Alert, Grid, Divider, CircularProgress
} from '@mui/material'
import { Add, People, Business, Group, Webhook } from '@mui/icons-material'

export default function AdminPage() {
  const [tab, setTab] = useState(0)
  const [users, setUsers] = useState<any[]>([])
  const [teams, setTeams] = useState<any[]>([])
  const [webhooks, setWebhooks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [userDialog, setUserDialog] = useState(false)
  const [teamDialog, setTeamDialog] = useState(false)
  const [webhookDialog, setWebhookDialog] = useState(false)
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'SALES' })
  const [teamForm, setTeamForm] = useState({ name: '', memberIds: [] as string[] })
  const [webhookForm, setWebhookForm] = useState({ url: '', events: ['booking.created'] })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [u, t, w] = await Promise.all([
        fetch('/api/admin/users').then(r => r.json()),
        fetch('/api/admin/teams').then(r => r.json()),
        fetch('/api/webhooks').then(r => r.json())
      ])
      setUsers(u || [])
      setTeams(t || [])
      setWebhooks(w || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  const handleCreateUser = async () => {
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userForm)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setUsers(u => [...u, data])
      setUserDialog(false)
      setUserForm({ name: '', email: '', password: '', role: 'SALES' })
      setSuccess('User created successfully')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreateTeam = async () => {
    setSubmitting(true)
    try {
      const res = await fetch('/api/admin/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teamForm)
      })
      const data = await res.json()
      setTeams(t => [...t, data])
      setTeamDialog(false)
      setTeamForm({ name: '', memberIds: [] })
      setSuccess('Team created successfully')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreateWebhook = async () => {
    setSubmitting(true)
    try {
      const res = await fetch('/api/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(webhookForm)
      })
      const data = await res.json()
      setWebhooks(w => [...w, data])
      setWebhookDialog(false)
      setSuccess('Webhook created')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Admin Panel</Typography>
          <Typography color="text.secondary" mt={0.5}>Manage users, teams, and system settings</Typography>
        </Box>
      </Stack>

      {success && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>{error}</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <Tab label="Users" icon={<People />} iconPosition="start" />
        <Tab label="Teams" icon={<Group />} iconPosition="start" />
        <Tab label="Webhooks" icon={<Webhook />} iconPosition="start" />
      </Tabs>

      {/* Users Tab */}
      {tab === 0 && (
        <Card>
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h6" fontWeight={600}>{users.length} Users</Typography>
              <Button startIcon={<Add />} variant="contained" onClick={() => setUserDialog(true)}>
                Add User
              </Button>
            </Stack>
            <Paper variant="outlined" sx={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ '& .MuiTableCell-root': { borderColor: 'rgba(255,255,255,0.06)', color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 } }}>
                    <TableCell>Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Working Days</TableCell>
                    <TableCell>Joined</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 5 }).map((_, j) => (
                          <TableCell key={j}><CircularProgress size={16} /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : users.map(user => (
                    <TableRow key={user.id} sx={{ '& .MuiTableCell-root': { borderColor: 'rgba(255,255,255,0.04)' } }}>
                      <TableCell><Typography variant="body2" fontWeight={500}>{user.name}</Typography></TableCell>
                      <TableCell><Typography variant="body2" color="text.secondary">{user.email}</Typography></TableCell>
                      <TableCell>
                        <Chip label={user.role} size="small"
                          color={user.role === 'ADMIN' ? 'primary' : 'default'}
                          sx={{ fontSize: '0.7rem' }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {user.availability?.filter((a: any) => a.isActive).length || 0} days/week
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </CardContent>
        </Card>
      )}

      {/* Teams Tab */}
      {tab === 1 && (
        <Card>
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h6" fontWeight={600}>{teams.length} Teams</Typography>
              <Button startIcon={<Add />} variant="contained" onClick={() => setTeamDialog(true)}>
                Create Team
              </Button>
            </Stack>
            <Grid container spacing={2}>
              {teams.map(team => (
                <Grid item xs={12} sm={6} md={4} key={team.id}>
                  <Paper variant="outlined" sx={{ p: 3, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <Stack direction="row" spacing={1.5} alignItems="center" mb={2}>
                      <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: 'rgba(110,231,183,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Group sx={{ color: 'primary.main', fontSize: 20 }} />
                      </Box>
                      <Box>
                        <Typography variant="body1" fontWeight={600}>{team.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{team._count?.members || 0} members</Typography>
                      </Box>
                    </Stack>
                    <Stack direction="row" flexWrap="wrap" gap={0.5}>
                      {team.members?.slice(0, 4).map((m: any) => (
                        <Chip key={m.userId} label={m.user?.name} size="small" variant="outlined" sx={{ fontSize: '0.7rem', borderColor: 'rgba(255,255,255,0.1)' }} />
                      ))}
                      {team.members?.length > 4 && (
                        <Chip label={`+${team.members.length - 4}`} size="small" sx={{ fontSize: '0.7rem' }} />
                      )}
                    </Stack>
                  </Paper>
                </Grid>
              ))}
              {teams.length === 0 && !loading && (
                <Grid item xs={12}>
                  <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
                    <Group sx={{ fontSize: 48, mb: 1, opacity: 0.3 }} />
                    <Typography variant="body2">No teams created yet</Typography>
                  </Box>
                </Grid>
              )}
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Webhooks Tab */}
      {tab === 2 && (
        <Card>
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
              <Box>
                <Typography variant="h6" fontWeight={600}>Webhook Endpoints</Typography>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  Receive real-time notifications when bookings are created or updated
                </Typography>
              </Box>
              <Button startIcon={<Add />} variant="contained" onClick={() => setWebhookDialog(true)}>
                Add Webhook
              </Button>
            </Stack>
            {webhooks.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
                <Webhook sx={{ fontSize: 48, mb: 1, opacity: 0.3 }} />
                <Typography variant="body2">No webhooks configured</Typography>
              </Box>
            ) : (
              <Stack spacing={2}>
                {webhooks.map(wh => (
                  <Paper key={wh.id} variant="outlined" sx={{ p: 2.5, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Box>
                        <Typography variant="body2" fontWeight={500} sx={{ fontFamily: 'monospace' }}>{wh.url}</Typography>
                        <Stack direction="row" spacing={0.5} mt={1} flexWrap="wrap" gap={0.5}>
                          {wh.events.map((e: string) => (
                            <Chip key={e} label={e} size="small" variant="outlined" sx={{ fontSize: '0.65rem', borderColor: 'rgba(110,231,183,0.3)', color: 'primary.main' }} />
                          ))}
                        </Stack>
                      </Box>
                      <Chip label={wh.isActive ? 'Active' : 'Inactive'} size="small" color={wh.isActive ? 'success' : 'default'} />
                    </Stack>
                    <Divider sx={{ my: 1.5, borderColor: 'rgba(255,255,255,0.04)' }} />
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                      Secret: {wh.secret}
                    </Typography>
                  </Paper>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create User Dialog */}
      <Dialog open={userDialog} onClose={() => setUserDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New User</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={1}>
            <TextField label="Full Name" value={userForm.name} onChange={e => setUserForm(f => ({ ...f, name: e.target.value }))} fullWidth required />
            <TextField label="Email" type="email" value={userForm.email} onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))} fullWidth required />
            <TextField label="Password" type="password" value={userForm.password} onChange={e => setUserForm(f => ({ ...f, password: e.target.value }))} fullWidth required />
            <TextField select label="Role" value={userForm.role} onChange={e => setUserForm(f => ({ ...f, role: e.target.value }))} fullWidth>
              <MenuItem value="SALES">Sales</MenuItem>
              <MenuItem value="ADMIN">Admin</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setUserDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateUser} disabled={submitting || !userForm.name || !userForm.email || !userForm.password}>
            {submitting ? 'Creating...' : 'Create User'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Team Dialog */}
      <Dialog open={teamDialog} onClose={() => setTeamDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Team</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={1}>
            <TextField label="Team Name" value={teamForm.name} onChange={e => setTeamForm(f => ({ ...f, name: e.target.value }))} fullWidth required />
            <Box>
              <Typography variant="body2" mb={1} color="text.secondary">Select Members</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1}>
                {users.filter(u => u.role === 'SALES').map(u => {
                  const selected = teamForm.memberIds.includes(u.id)
                  return (
                    <Chip
                      key={u.id}
                      label={u.name}
                      onClick={() => setTeamForm(f => ({
                        ...f,
                        memberIds: selected ? f.memberIds.filter(id => id !== u.id) : [...f.memberIds, u.id]
                      }))}
                      variant={selected ? 'filled' : 'outlined'}
                      color={selected ? 'primary' : 'default'}
                      sx={{ cursor: 'pointer' }}
                    />
                  )
                })}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setTeamDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateTeam} disabled={submitting || !teamForm.name}>
            {submitting ? 'Creating...' : 'Create Team'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Webhook Dialog */}
      <Dialog open={webhookDialog} onClose={() => setWebhookDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Webhook Endpoint</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={1}>
            <TextField label="Endpoint URL" value={webhookForm.url} onChange={e => setWebhookForm(f => ({ ...f, url: e.target.value }))} fullWidth placeholder="https://your-crm.com/webhook" required />
            <Box>
              <Typography variant="body2" mb={1} color="text.secondary">Events to receive</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1}>
                {['booking.created', 'booking.cancelled', 'booking.completed'].map(evt => {
                  const selected = webhookForm.events.includes(evt)
                  return (
                    <Chip
                      key={evt}
                      label={evt}
                      onClick={() => setWebhookForm(f => ({
                        ...f,
                        events: selected ? f.events.filter(e => e !== evt) : [...f.events, evt]
                      }))}
                      variant={selected ? 'filled' : 'outlined'}
                      color={selected ? 'primary' : 'default'}
                      sx={{ cursor: 'pointer', fontSize: '0.75rem' }}
                    />
                  )
                })}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setWebhookDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateWebhook} disabled={submitting || !webhookForm.url}>
            {submitting ? 'Adding...' : 'Add Webhook'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
