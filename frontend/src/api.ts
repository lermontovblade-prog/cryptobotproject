const API_URL = 'http://localhost:4000/api';

async function request(path: string, options?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  // Users
  createUser: (username: string) => request('/users', { method: 'POST', body: JSON.stringify({ username }) }),
  getUsers: () => request('/users'),
  getUser: (id: string) => request(`/users/${id}`),
  deposit: (id: string, amount: number) => request(`/users/${id}/deposit`, { method: 'POST', body: JSON.stringify({ amount }) }),
  getUserBids: (userId: string) => request(`/users/${userId}/bids`),

  // Auctions
  createAuction: (data: any) => request('/auctions', { method: 'POST', body: JSON.stringify(data) }),
  getAuctions: () => request('/auctions'),
  getAuction: (id: string) => request(`/auctions/${id}`),
  getLeaderboard: (id: string) => request(`/auctions/${id}/leaderboard`),
  placeBid: (auctionId: string, userId: string, amount: number) => 
    request(`/auctions/${auctionId}/bids`, { method: 'POST', body: JSON.stringify({ userId, amount }) }),
  increaseBid: (bidId: string, newAmount: number) => 
    request(`/bids/${bidId}`, { method: 'PUT', body: JSON.stringify({ newAmount }) })
};
