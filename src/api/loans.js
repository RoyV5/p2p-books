import api from '../config/api';

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function getLoans(role, token) {
  const response = await api.get('/loans', {
    params: role ? { role } : undefined,
    headers: authHeaders(token),
  });

  return response.data;
}

export async function requestLoan(isbn, ownerId, token) {
  const response = await api.post(
    '/loans',
    { isbn, ownerId },
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
}

export async function acceptLoan(id, dueDate, token) {
  const response = await api.post(
    `/loans/${id}/accept`,
    dueDate ? { dueDate } : {},
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
}

export async function declineLoan(id, token) {
  const response = await api.post(
    `/loans/${id}/decline`,
    {},
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
}

export async function cancelLoan(id, token) {
  const response = await api.post(
    `/loans/${id}/cancel`,
    {},
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
}

export async function confirmReturn(id, token) {
  const response = await api.post(
    `/loans/${id}/return`,
    {},
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
}
