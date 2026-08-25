import api from '../config/api';

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function getNotifications({ unread, limit } = {}, token) {
  const params = {};
  if (unread) params.unread = 'true';
  if (limit) params.limit = limit;

  const response = await api.get('/notifications', {
    params: Object.keys(params).length ? params : undefined,
    headers: authHeaders(token),
  });

  return response.data;
}

export async function markNotificationRead(id, token) {
  const response = await api.post(
    `/notifications/${id}/read`,
    {},
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
}

export async function markAllNotificationsRead(token) {
  const response = await api.post(
    '/notifications/read-all',
    {},
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
}

export async function deleteNotification(id, token) {
  await api.delete(`/notifications/${id}`, {
    headers: authHeaders(token),
  });
}

export async function deleteAllNotifications(token) {
  await api.delete('/notifications', {
    headers: authHeaders(token),
  });
}
