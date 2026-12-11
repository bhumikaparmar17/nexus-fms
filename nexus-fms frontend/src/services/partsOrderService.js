import { apiClient } from './api';

export const partsOrderService = {
  getPartsOrders: () => apiClient.get('/parts-orders'),
  createPartsOrder: (data) => apiClient.post('/parts-orders', data),
  updatePartsOrderStatus: (id, status) => apiClient.put(`/parts-orders/${id}/status`, { status }),
};
