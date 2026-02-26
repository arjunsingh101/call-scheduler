'use client'
import { useState, useEffect, createContext, useContext } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  Box, Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Typography, Avatar, Divider, IconButton, Stack, Chip, CircularProgress
} from '@mui/material'
import {
  Dashboard, EventNote, AccessTime, Block, Group, Business,
  Logout, Menu as MenuIcon, ChevronLeft, Webhook, Settings
} from '@mui/icons-material'

const DRAWER_WIDTH = 260

interface AuthUser {
  id: string
  name: string
  email: string
  role: string
  organization: { id: string; name: string }
}

const AuthContext = createContext<{ user: AuthUser | null; logout: () => void }>({ user: null, logout: () => {} })
export const useAuth = () => useContext(AuthContext)

const navItems = [
  { label: 'Dashboard', href: '/crm/dashboard', icon: <Dashboard />, roles: ['ADMIN', 'SALES'] },
  { label: 'Bookings', href: '/crm/bookings', icon: <EventNote />, roles: ['ADMIN', 'SALES'] },
  { label: 'Availability', href: '/crm/availability', icon: <AccessTime />, roles: ['ADMIN', 'SALES'] },
  { label: 'Admin Panel', href: '/crm/admin', icon: <Settings />, roles: ['ADMIN'] }
]

export default function CRMLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(true)

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.id) setUser(data)
        else if (pathname !== '/crm/login') router.push('/crm/login')
      })
      .finally(() => setLoading(false))
  }, [])

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/crm/login')
  }

  if (pathname === '/crm/login') return <>{children}</>
  if (loading) return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <CircularProgress />
    </Box>
  )
  if (!user) return null

  const filteredNav = navItems.filter(n => n.roles.includes(user.role))

  return (
    <AuthContext.Provider value={{ user, logout }}>
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        <Drawer
          variant="permanent"
          sx={{
            width: open ? DRAWER_WIDTH : 72,
            flexShrink: 0,
            transition: 'width 0.25s',
            '& .MuiDrawer-paper': {
              width: open ? DRAWER_WIDTH : 72,
              transition: 'width 0.25s',
              overflow: 'hidden',
              bgcolor: '#0d0d0d',
              borderRight: '1px solid rgba(255,255,255,0.06)',
              boxSizing: 'border-box'
            }
          }}
        >
          {/* Logo area */}
          <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 64 }}>
            <Box sx={{
              width: 36, height: 36, borderRadius: 2,
              bgcolor: 'primary.main',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0
            }}>
              <EventNote sx={{ color: '#0a0a0a', fontSize: 20 }} />
            </Box>
            {open && (
              <Typography variant="h6" fontWeight={700} sx={{ whiteSpace: 'nowrap', fontSize: '1rem' }}>
                CallScheduler
              </Typography>
            )}
            <IconButton size="small" onClick={() => setOpen(o => !o)} sx={{ ml: 'auto' }}>
              {open ? <ChevronLeft fontSize="small" /> : <MenuIcon fontSize="small" />}
            </IconButton>
          </Box>

          <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />

          {/* Nav */}
          <List sx={{ px: 1, py: 2, flexGrow: 1 }}>
            {filteredNav.map(item => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <ListItem key={item.href} disablePadding sx={{ mb: 0.5 }}>
                  <ListItemButton
                    onClick={() => router.push(item.href)}
                    sx={{
                      borderRadius: 2,
                      px: 1.5,
                      py: 1.25,
                      bgcolor: active ? 'rgba(110,231,183,0.1)' : 'transparent',
                      color: active ? 'primary.main' : 'text.secondary',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.05)', color: 'text.primary' },
                      minWidth: 0
                    }}
                  >
                    <ListItemIcon sx={{ color: 'inherit', minWidth: 36 }}>
                      {item.icon}
                    </ListItemIcon>
                    {open && <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: active ? 600 : 400 }} />}
                  </ListItemButton>
                </ListItem>
              )
            })}
          </List>

          <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />

          {/* User */}
          <Box sx={{ p: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', color: '#0a0a0a', fontSize: '0.875rem', fontWeight: 700, flexShrink: 0 }}>
                {user.name.charAt(0)}
              </Avatar>
              {open && (
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={600} noWrap>{user.name}</Typography>
                  <Chip label={user.role} size="small" sx={{ fontSize: '0.65rem', height: 18, bgcolor: 'rgba(110,231,183,0.1)', color: 'primary.main' }} />
                </Box>
              )}
              <IconButton size="small" onClick={logout} title="Logout">
                <Logout fontSize="small" />
              </IconButton>
            </Stack>
          </Box>
        </Drawer>

        {/* Main content */}
        <Box component="main" sx={{ flexGrow: 1, p: 3, overflow: 'auto', bgcolor: 'background.default' }}>
          {children}
        </Box>
      </Box>
    </AuthContext.Provider>
  )
}
