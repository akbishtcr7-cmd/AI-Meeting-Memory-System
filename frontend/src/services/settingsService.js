import api from '../utils/api'

const settingsService = {
  async getSettings() {
    const { data } = await api.get('/users/settings')
    return data.data
  },
  async updateSettings(settings) {
    const { data } = await api.put('/users/settings', settings)
    return data.data
  },
}

export default settingsService
