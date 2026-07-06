import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import notificationService from '../../services/notificationService'

export const fetchNotifications = createAsyncThunk('notifications/fetchAll', async (params, thunkAPI) => {
  try {
    return await notificationService.getNotifications(params)
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch notifications')
  }
})

export const fetchUnreadCount = createAsyncThunk('notifications/fetchUnreadCount', async (_, thunkAPI) => {
  try {
    return await notificationService.getUnreadCount()
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch unread count')
  }
})

export const markNotificationRead = createAsyncThunk('notifications/markRead', async (id, thunkAPI) => {
  try {
    return await notificationService.markAsRead(id)
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to mark as read')
  }
})

export const markAllNotificationsRead = createAsyncThunk('notifications/markAllRead', async (_, thunkAPI) => {
  try {
    await notificationService.markAllAsRead()
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to mark all as read')
  }
})

export const removeNotification = createAsyncThunk('notifications/remove', async (id, thunkAPI) => {
  try {
    await notificationService.deleteNotification(id)
    return id
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to delete notification')
  }
})

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    unreadCount: 0,
    isLoading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => { state.isLoading = true })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false
        state.items = action.payload.notifications
        state.unreadCount = action.payload.unreadCount
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.isLoading = false; state.error = action.payload
      })
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload.unreadCount
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const idx = state.items.findIndex(n => n._id === action.payload._id)
        if (idx !== -1 && !state.items[idx].read) {
          state.items[idx].read = true
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        }
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items = state.items.map(n => ({ ...n, read: true }))
        state.unreadCount = 0
      })
      .addCase(removeNotification.fulfilled, (state, action) => {
        const removed = state.items.find(n => n._id === action.payload)
        state.items = state.items.filter(n => n._id !== action.payload)
        if (removed && !removed.read) state.unreadCount = Math.max(0, state.unreadCount - 1)
      })
  },
})

export default notificationSlice.reducer
