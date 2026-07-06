import api from '../utils/api'

const notificationService = {
  async getNotifications(params = {}) {
    const { data } = await api.get('/notifications', { params })
    return data.data
  },
  async getUnreadCount() {
    const { data } = await api.get('/notifications/unread-count')
    return data.data
  },
  async markAsRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`)
    return data.data
  },
  async markAllAsRead() {
    await api.patch('/notifications/read-all')
  },
  async deleteNotification(id) {
    await api.delete(`/notifications/${id}`)
  },
  async clearReadNotifications() {
    await api.delete('/notifications/clear-read')
  },
}

export default notificationService
