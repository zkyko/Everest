'use client'

import { Fab, Badge } from '@mui/material'
import { ShoppingCart } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/lib/store'
import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'

const MotionFab = motion(Fab)

export default function CartFAB() {
  const router = useRouter()
  const { items } = useCartStore()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <AnimatePresence>
      {itemCount > 0 && (
        <MotionFab
          color="primary"
          aria-label="cart"
          onClick={() => router.push('/cart')}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1000,
            width: 64,
            height: 64,
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            transition: 'transform 0.2s',
          }}
        >
          <Badge 
            badgeContent={itemCount} 
            color="error"
            sx={{
              '& .MuiBadge-badge': {
                backgroundColor: '#E74C3C',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '0.9rem',
                minWidth: 24,
                height: 24,
                borderRadius: 12,
                border: '2px solid white'
              }
            }}
          >
            <ShoppingCart size={28} />
          </Badge>
        </MotionFab>
      )}
    </AnimatePresence>
  )
}
