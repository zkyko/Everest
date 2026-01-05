'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Box, Typography, Card, CardContent, Chip, IconButton,
  CircularProgress, Select, MenuItem, FormControl, InputLabel, Grid
} from '@mui/material'
import { Package, Clock, CheckCircle2, RefreshCw, ChevronRight, ChefHat, Timer, ArrowRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '@/lib/api'
import { useToast } from '@/components/Toast'
import OrderDetailModal from '@/components/OrderDetailModal'
import OrderAlert from '@/components/OrderAlert'
import { statusColors } from '@/lib/theme'
import { supabasePublic } from '@/lib/supabase-public'

const MotionCard = motion(Card)

export default function AdminOrders() {
  const { addToast } = useToast()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [alertOrder, setAlertOrder] = useState<any>(null)
  const acknowledgedOrders = useRef<Set<string>>(new Set())

  const fetchData = useCallback(async () => {
    try {
      const response = await api.get('/admin/orders')
      const fetchedOrders = response.data || []
      setOrders(fetchedOrders)
      
      // Check for new unacknowledged orders
      const newOrders = fetchedOrders.filter((o: any) => 
        o.status === 'NEW' && 
        !acknowledgedOrders.current.has(o.id)
      )
      
      if (newOrders.length > 0 && !alertOrder) {
        setAlertOrder(newOrders[0])
      }
    } catch (err: any) {
      console.error('Error fetching orders:', err)
      if (err.response?.status === 401) {
        window.location.href = '/login'
        return
      }
      const errorMessage = err?.response?.data?.error || err?.response?.data?.detail || err?.message || 'Failed to load orders'
      addToast('error', errorMessage)
      setOrders([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [alertOrder, addToast])

  useEffect(() => {
    fetchData()
    
    const channel = supabasePublic
      .channel('admin-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          console.log('🔥 Realtime order update:', payload)
          fetchData()
        }
      )
      .subscribe()

    const interval = setInterval(fetchData, 30000)
    
    return () => {
      channel.unsubscribe()
      clearInterval(interval)
    }
  }, [fetchData])

  const handleRefresh = () => {
    setRefreshing(true)
    fetchData()
    addToast('info', 'Refreshing orders...')
  }

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      await api.post(`/admin/orders/${orderId}/status`, { status: newStatus })
      addToast('success', 'Order status updated!')
      fetchData()
    } catch (error: any) {
      addToast('error', error.response?.data?.detail || 'Failed to update status')
    }
  }

  const handleAcknowledgeAlert = async () => {
    if (alertOrder) {
      try {
        await api.post(`/admin/orders/${alertOrder.id}/status`, { status: 'PREP' })
        acknowledgedOrders.current.add(alertOrder.id)
        setAlertOrder(null)
        addToast('success', 'Order sent to kitchen!')
        fetchData()
      } catch (error) {
        console.error('Error acknowledging order:', error)
        addToast('error', 'Failed to update order status')
      }
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NEW': return statusColors.veryHigh // Red/Orange for urgency
      case 'PREP': return statusColors.high // Orange/Yellow
      case 'READY': return statusColors.low // Green
      case 'COMPLETED': return '#888'
      default: return '#888'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'NEW': return 'New Order'
      case 'PREP': return 'Preparing'
      case 'READY': return 'Ready'
      case 'COMPLETED': return 'Completed'
      default: return status
    }
  }

  const filteredOrders = statusFilter === 'all' 
    ? orders 
    : orders.filter((o: any) => o.status === statusFilter)

  if (loading && orders.length === 0) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3, maxWidth: 1600, mx: 'auto' }}>
      <OrderAlert 
        open={!!alertOrder} 
        order={alertOrder} 
        onAcknowledge={handleAcknowledgeAlert}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 4 }}>
        <Box>
          <Typography variant="h1" sx={{ mb: 1, letterSpacing: '-0.02em' }}>Live Orders</Typography>
          <Typography variant="body1" color="text.secondary">Kitchen Display System</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ borderRadius: 2 }}
            >
              <MenuItem value="all">All Orders</MenuItem>
              <MenuItem value="NEW">New</MenuItem>
              <MenuItem value="PREP">Preparing</MenuItem>
              <MenuItem value="READY">Ready</MenuItem>
              <MenuItem value="COMPLETED">Completed</MenuItem>
            </Select>
          </FormControl>
          <IconButton 
            onClick={handleRefresh} 
            disabled={refreshing}
            sx={{ bgcolor: 'action.hover', borderRadius: 2 }}
          >
            <RefreshCw size={20} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
          </IconButton>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <AnimatePresence>
          {filteredOrders.length === 0 ? (
            <Grid item xs={12}>
              <Box sx={{ 
                textAlign: 'center', 
                py: 12, 
                bgcolor: 'rgba(0,0,0,0.02)', 
                borderRadius: 4,
                border: '2px dashed rgba(0,0,0,0.05)'
              }}>
                <ChefHat size={64} style={{ margin: '0 auto 16px', opacity: 0.2 }} />
                <Typography variant="h3" color="text.secondary" sx={{ mb: 1 }}>All caught up!</Typography>
                <Typography color="text.secondary">Waiting for new orders...</Typography>
              </Box>
            </Grid>
          ) : (
            filteredOrders.map((order: any) => {
              const itemCount = order.items?.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) || 1
              const timeSince = Math.floor((new Date().getTime() - new Date(order.created_at).getTime()) / 60000)
              
              return (
                <Grid item xs={12} md={6} lg={4} key={order.id}>
                  <MotionCard 
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                    sx={{ 
                      height: '100%',
                      position: 'relative',
                      overflow: 'visible',
                      border: 'none',
                      boxShadow: order.status === 'NEW' 
                        ? '0 12px 40px rgba(231, 76, 60, 0.15)' 
                        : '0 4px 20px rgba(0,0,0,0.05)',
                      bgcolor: 'background.paper',
                      '&:hover': { translateY: -4 }
                    }}
                  >
                    {/* Status Stripe */}
                    <Box sx={{ 
                      position: 'absolute', 
                      top: 0, left: 0, bottom: 0, width: 6, 
                      bgcolor: getStatusColor(order.status),
                      borderTopLeftRadius: 16,
                      borderBottomLeftRadius: 16
                    }} />

                    <CardContent sx={{ p: 3, pl: 4 }}>
                      {/* Header */}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                        <Box>
                           <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Typography variant="h5" sx={{ fontWeight: 800 }}>
                              #{String(order.id).slice(-4)}
                            </Typography>
                            {order.status === 'NEW' && (
                              <Chip 
                                label="NEW" 
                                size="small" 
                                sx={{ 
                                  bgcolor: 'error.main', 
                                  color: 'white', 
                                  fontWeight: 800,
                                  height: 20,
                                  fontSize: '0.7rem'
                                }} 
                              />
                            )}
                          </Box>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>
                            {order.customer_name || 'Guest'}
                          </Typography>
                        </Box>
                        <Box sx={{ textAlign: 'right' }}>
                         <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
                            ${parseFloat(order.total_amount || 0).toFixed(2)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'flex-end' }}>
                            <Timer size={12} />
                            {timeSince}m ago
                          </Typography>
                        </Box>
                      </Box>

                      {/* Items Preview */}
                      <Box sx={{ 
                        p: 2, 
                        bgcolor: 'action.hover', 
                        borderRadius: 2, 
                        mb: 3,
                        border: '1px solid',
                        borderColor: 'divider'
                      }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Package size={18} color="#666" />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
                          </Typography>
                        </Box>
                      </Box>

                      {/* Actions */}
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <FormControl size="small" fullWidth>
                          <Select
                            value={order.status}
                            onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                            sx={{ 
                              borderRadius: 2,
                              bgcolor: 'background.paper',
                              fontSize: '0.875rem',
                              fontWeight: 600
                            }}
                          >
                            <MenuItem value="NEW">New</MenuItem>
                            <MenuItem value="PREP">Preparing</MenuItem>
                            <MenuItem value="READY">Ready</MenuItem>
                            <MenuItem value="COMPLETED">Completed</MenuItem>
                          </Select>
                        </FormControl>
                        <IconButton
                          onClick={() => {
                            setSelectedOrder(order)
                            setDetailModalOpen(true)
                          }}
                          sx={{ 
                            bgcolor: 'primary.main', 
                            color: 'white',
                            borderRadius: 2,
                            '&:hover': { bgcolor: 'primary.dark' }
                          }}
                        >
                          <ArrowRight size={20} />
                        </IconButton>
                      </Box>
                    </CardContent>
                  </MotionCard>
                </Grid>
              )
            })
          )}
        </AnimatePresence>
      </Grid>

      <OrderDetailModal
        open={detailModalOpen}
        order={selectedOrder}
        onClose={() => {
          setDetailModalOpen(false)
          setSelectedOrder(null)
        }}
      />
    </Box>
  )
}

