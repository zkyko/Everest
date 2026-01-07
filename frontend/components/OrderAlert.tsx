'use client'

import { useEffect, useRef, useCallback } from 'react'
import { Dialog, Box, Typography, Button, IconButton } from '@mui/material'
import { Bell, User, ShoppingBag, Clock, X, ChefHat } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { statusColors } from '@/lib/theme'

const MotionBox = motion(Box)

interface OrderAlertProps {
  open: boolean
  order: any
  onAcknowledge: () => void
}

export default function OrderAlert({ open, order, onAcknowledge }: OrderAlertProps) {
  const audioContextRef = useRef<AudioContext | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)

  const playWebAudioBeep = useCallback(() => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
      }
      
      const audioContext = audioContextRef.current
      
      const beep = (frequency: number, duration: number, delay: number) => {
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()
        
        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)
        
        oscillator.frequency.value = frequency
        oscillator.type = 'sine'
        
        gainNode.gain.setValueAtTime(0.5, audioContext.currentTime + delay)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + delay + duration)
        
        oscillator.start(audioContext.currentTime + delay)
        oscillator.stop(audioContext.currentTime + delay + duration)
      }
      
      // Premium "Chime" pattern
      beep(880, 0.6, 0)
      beep(1108, 0.6, 0.2) 
      beep(1318, 1.2, 0.4) 
    } catch (error) {
      console.error('Failed to play alert sound:', error)
    }
  }, [])

  const playAlertSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.play().catch(() => playWebAudioBeep())
      return
    }
    playWebAudioBeep()
  }, [playWebAudioBeep])

  useEffect(() => {
    if (open && order) {
      playAlertSound()
    }
  }, [open, order, playAlertSound])

  if (!order) return null

  // Calculate time since order
  const orderTime = new Date(order.created_at)
  const now = new Date()
  const diffMinutes = Math.floor((now.getTime() - orderTime.getTime()) / 60000)
  const timeAgo = diffMinutes === 0 ? 'Just now' : 
                  diffMinutes === 1 ? '1 min ago' : 
                  `${diffMinutes} mins ago`

  const itemCount = order.order_items?.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) 
                    || order.items?.length 
                    || 1

  return (
    <>
      <audio ref={audioRef} preload="auto">
        <source src="/sounds/order-alert.mp3" type="audio/mpeg" />
      </audio>

      <Dialog
        open={open}
        onClose={() => {}} 
        maxWidth="sm"
        fullWidth
        disableEscapeKeyDown
        PaperProps={{
          sx: {
            borderRadius: 4,
            bgcolor: 'rgba(255, 255, 255, 0.95)', // Light glass
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(0, 0, 0, 0.05)',
            boxShadow: '0 24px 48px rgba(0,0,0,0.1)', // Softer shadow
            overflow: 'hidden',
            outline: 'none', // Remove focus outline
          },
        }}
        BackdropProps={{
          sx: {
            bgcolor: 'rgba(255, 255, 255, 0.4)', // Lighter backdrop
            backdropFilter: 'blur(8px)'
          },
        }}
        TransitionComponent={motion.div as any}
        TransitionProps={{
          initial: { opacity: 0, scale: 0.9, y: 20 },
          animate: { opacity: 1, scale: 1, y: 0 },
          exit: { opacity: 0, scale: 0.9, y: 20 },
        } as any}
      >
        <Box sx={{ position: 'relative' }}>
          {/* Top colored accent line */}
          <Box sx={{ height: 6, width: '100%', background: 'linear-gradient(90deg, #F39C12, #E67E22)' }} />

          <Box sx={{ p: 4, textAlign: 'center' }}>
            {/* Animated Icon */}
            <MotionBox
              initial={{ scale: 0 }}
              animate={{ scale: 1, rotate: [0, -10, 10, -5, 5, 0] }}
              transition={{ type: 'spring', stiffness: 260, damping: 20, duration: 0.8 }}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%)', // Light orange bg
                mb: 3,
                boxShadow: '0 8px 24px rgba(230, 126, 34, 0.15)'
              }}
            >
              <Bell size={32} color="#E67E22" fill="#E67E22" />
            </MotionBox>

            <Typography 
              variant="overline" 
              sx={{ 
                display: 'block', 
                color: 'text.secondary',
                fontWeight: 700, 
                letterSpacing: '0.1em',
                mb: 1
              }}
            >
              New Order Received
            </Typography>

            <Typography
              variant="h3"
              sx={{
                fontWeight: 800,
                color: 'text.primary',
                mb: 4,
                letterSpacing: '-0.02em',
                background: 'linear-gradient(45deg, #1A1A1A, #444)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              #{String(order.id).slice(-4)}
            </Typography>

            {/* Order Details Card */}
            <Box 
              sx={{ 
                bgcolor: '#FAFAFA', 
                borderRadius: 3,
                p: 0,
                mb: 4,
                overflow: 'hidden',
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
              }}
            >
              {/* Items Summary */}
              <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <ShoppingBag size={18} color="#666" />
                  <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600 }}>
                    {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
                  </Typography>
                </Box>
                <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 700 }}>
                  ${parseFloat(order.total_amount || 0).toFixed(2)}
                </Typography>
              </Box>
              
              {/* Customer */}
              <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'white' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <User size={18} color="#666" />
                  <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600 }}>
                    {order.customer_name || 'Guest'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Clock size={14} color="#888" />
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                    {timeAgo}
                  </Typography>
                </Box>
              </Box>
            </Box>

            {/* Actions */}
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={onAcknowledge}
              sx={{
                py: 2,
                fontSize: '1rem',
                fontWeight: 700,
                background: 'linear-gradient(90deg, #F39C12, #E67E22)',
                color: 'white',
                borderRadius: 3,
                textTransform: 'none',
                boxShadow: '0 8px 16px rgba(230, 126, 34, 0.25)',
                '&:hover': {
                  background: 'linear-gradient(90deg, #E67E22, #D35400)',
                  boxShadow: '0 12px 20px rgba(230, 126, 34, 0.4)',
                  transform: 'translateY(-2px)'
                },
                '&:active': {
                  transform: 'translateY(1px)'
                }
              }}
            >
              Start Preparing
              <ChefHat size={18} style={{ marginLeft: 8 }} />
            </Button>
          </Box>
        </Box>
      </Dialog>
    </>
  )
}

