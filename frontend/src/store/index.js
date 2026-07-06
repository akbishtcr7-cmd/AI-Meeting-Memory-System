import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import meetingReducer from './slices/meetingSlice'
import themeReducer from './slices/themeSlice'
import notificationReducer from './slices/notificationSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    meetings: meetingReducer,
    theme: themeReducer,
    notifications: notificationReducer,
  },
})
