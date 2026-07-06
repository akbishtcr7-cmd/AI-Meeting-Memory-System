import { useSelector, useDispatch } from 'react-redux'
import {
  fetchNotifications, fetchUnreadCount, markNotificationRead,
  markAllNotificationsRead, removeNotification,
} from '../store/slices/notificationSlice'

export const useNotifications = () => {
  const dispatch = useDispatch()
  const { items, unreadCount, isLoading } = useSelector((state) => state.notifications)

  return {
    notifications: items,
    unreadCount,
    isLoading,
    fetchNotifications: (params) => dispatch(fetchNotifications(params)),
    fetchUnreadCount: () => dispatch(fetchUnreadCount()),
    markAsRead: (id) => dispatch(markNotificationRead(id)),
    markAllAsRead: () => dispatch(markAllNotificationsRead()),
    deleteNotification: (id) => dispatch(removeNotification(id)),
  }
}
