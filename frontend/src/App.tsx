import React, { useState, useEffect, useCallback } from 'react';
import { api } from './api';

// стили вынес сюда чтобы не засорять jsx
const styles: Record<string, React.CSSProperties> = {
  container: { maxWidth: 1200, margin: '0 auto', padding: 20, fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 },
  title: { margin: 0, fontSize: 24 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 20, alignItems: 'start' },
  card: { border: '1px solid #ddd', borderRadius: 8, padding: 16, background: '#fff', minHeight: 200 },
  cardTitle: { margin: '0 0 12px', fontSize: 18 },
  input: { width: '100%', padding: 8, marginBottom: 8, border: '1px solid #ccc', borderRadius: 4, boxSizing: 'border-box' as const },
  label: { display: 'block', fontSize: 12, color: '#666', marginBottom: 4 },
  btn: { padding: '8px 16px', background: '#0088cc', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', marginRight: 8 },
  select: { width: '100%', padding: 8, marginBottom: 8, border: '1px solid #ccc', borderRadius: 4 },
  list: { listStyle: 'none', padding: 0, margin: 0 },
  listItem: { padding: '8px 0', borderBottom: '1px solid #eee' },
  badge: { display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 12, marginLeft: 8 },
  badgeActive: { background: '#4caf50', color: '#fff' },
  badgeCompleted: { background: '#9e9e9e', color: '#fff' },
  badgePending: { background: '#ff9800', color: '#fff' },
  timer: { fontSize: 24, fontWeight: 'bold', color: '#e91e63', textAlign: 'center' as const, margin: '10px 0' },
  leaderboard: { maxHeight: 300, overflow: 'auto' },
  rank: { display: 'inline-block', width: 30, fontWeight: 'bold' },
  error: { color: '#f44336', marginTop: 8 },
  success: { color: '#4caf50', marginTop: 8 },
  userInfo: { background: '#f5f5f5', padding: 12, borderRadius: 4, marginBottom: 12 }
};

function App() {
  const [users, setUsers] = useState<any[]>([]);
  const [auctions, setAuctions] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedAuction, setSelectedAuction] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [newUsername, setNewUsername] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [timeLeft, setTimeLeft] = useState('');

  const [auctionForm, setAuctionForm] = useState({
    title: '', 
    totalItems: '10', 
    itemsPerRound: '2',
    firstRoundDuration: '60', 
    roundDuration: '30', 
    antiSnipeSeconds: '10'
  });

  // загрузка данных
  const loadData = useCallback(async () => {
    try {
      const [usersData, auctionsData] = await Promise.all([
        api.getUsers(), 
        api.getAuctions()
      ]);
      setUsers(usersData);
      setAuctions(auctionsData);
      
      if (selectedUser) {
        const updated = await api.getUser(selectedUser._id);
        setSelectedUser(updated);
      }
      if (selectedAuction) {
        const [auction, lb] = await Promise.all([
          api.getAuction(selectedAuction._id),
          api.getLeaderboard(selectedAuction._id)
        ]);
        setSelectedAuction(auction);
        setLeaderboard(lb);
      }
    } catch (e) {
      // ignore
    }
  }, [selectedUser?._id, selectedAuction?._id]);

  // обновляем данные каждые 2 сек
  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 2000);
    return () => clearInterval(interval);
  }, [loadData]);

  // таймер раунда
  useEffect(() => {
    if (!selectedAuction) return;
    
    const updateTimer = () => {
      const round = selectedAuction.rounds?.find((r: any) => r.status === 'active');
      if (!round) { 
        setTimeLeft(''); 
        return; 
      }
      
      const diff = new Date(round.endTime).getTime() - Date.now();
      if (diff <= 0) { 
        setTimeLeft('Round ending...'); 
        return; 
      }
      
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
    };
    
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [selectedAuction]);

  const showMessage = (msg: string, isError = false) => {
    if (isError) { 
      setError(msg); 
      setSuccess(''); 
    } else { 
      setSuccess(msg); 
      setError(''); 
    }
    setTimeout(() => { setError(''); setSuccess(''); }, 3000);
  };

  const handleCreateUser = async () => {
    if (!newUsername.trim()) return;
    try {
      await api.createUser(newUsername.trim());
      setNewUsername('');
      showMessage('User created!');
      loadData();
    } catch (e: any) { 
      showMessage(e.message, true); 
    }
  };

  const handleDeposit = async () => {
    if (!selectedUser || !depositAmount) return;
    try {
      await api.deposit(selectedUser._id, Number(depositAmount));
      setDepositAmount('');
      showMessage('Deposit successful!');
      loadData();
    } catch (e: any) { 
      showMessage(e.message, true); 
    }
  };

  const handleCreateAuction = async () => {
    if (!auctionForm.title) return;
    try {
      const auction = await api.createAuction({
        title: auctionForm.title,
        totalItems: Number(auctionForm.totalItems),
        itemsPerRound: Number(auctionForm.itemsPerRound),
        firstRoundDuration: Number(auctionForm.firstRoundDuration),
        roundDuration: Number(auctionForm.roundDuration),
        antiSnipeSeconds: Number(auctionForm.antiSnipeSeconds)
      });
      setAuctionForm({ ...auctionForm, title: '' });
      setSelectedAuction(auction);
      showMessage('Auction created!');
      loadData();
    } catch (e: any) { 
      showMessage(e.message, true); 
    }
  };

  const handlePlaceBid = async () => {
    if (!selectedUser || !selectedAuction || !bidAmount) return;
    try {
      await api.placeBid(selectedAuction._id, selectedUser._id, Number(bidAmount));
      setBidAmount('');
      showMessage('Bid placed!');
      loadData();
    } catch (e: any) { 
      showMessage(e.message, true); 
    }
  };

  const activeRound = selectedAuction?.rounds?.find((r: any) => r.status === 'active');
  const minBidToWin = leaderboard.length >= (activeRound?.itemsCount || 0) 
    ? (leaderboard[activeRound?.itemsCount - 1]?.amount || 0) + 1 
    : 1;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Gift Auction</h1>
        {selectedUser && (
          <div>
            <strong>{selectedUser.username}</strong> | 
            Balance: <strong>{selectedUser.balance}</strong>⭐ | 
            Locked: <strong>{selectedUser.lockedBalance}</strong>⭐
          </div>
        )}
      </div>

      {error && <div style={styles.error}>{error}</div>}
      {success && <div style={styles.success}>{success}</div>}

      <div style={styles.grid}>
        
        {/* юзеры */}
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Users</h3>
          <input 
            style={styles.input} 
            placeholder="Username" 
            value={newUsername} 
            onChange={e => setNewUsername(e.target.value)} 
            onKeyDown={e => e.key === 'Enter' && handleCreateUser()} 
          />
          <button style={styles.btn} onClick={handleCreateUser}>Create User</button>
          
          <select 
            style={{ ...styles.select, marginTop: 12 }} 
            value={selectedUser?._id || ''} 
            onChange={e => setSelectedUser(users.find(u => u._id === e.target.value) || null)}
          >
            <option value="">Select user...</option>
            {users.map(u => (
              <option key={u._id} value={u._id}>
                {u.username} ({u.balance}⭐)
              </option>
            ))}
          </select>

          {selectedUser && (
            <div style={styles.userInfo}>
              <input 
                style={styles.input} 
                type="number" 
                placeholder="Amount" 
                value={depositAmount} 
                onChange={e => setDepositAmount(e.target.value)} 
              />
              <button style={styles.btn} onClick={handleDeposit}>Deposit</button>
            </div>
          )}
        </div>

        {/* создание аукциона */}
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Create Auction</h3>
          
          <label style={styles.label}>Название аукциона</label>
          <input 
            style={styles.input} 
            placeholder="Title" 
            value={auctionForm.title} 
            onChange={e => setAuctionForm({ ...auctionForm, title: e.target.value })} 
          />
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label style={styles.label}>Всего товаров</label>
              <input 
                style={styles.input} 
                type="number" 
                value={auctionForm.totalItems} 
                onChange={e => setAuctionForm({ ...auctionForm, totalItems: e.target.value })} 
              />
            </div>
            <div>
              <label style={styles.label}>Товаров за раунд</label>
              <input 
                style={styles.input} 
                type="number" 
                value={auctionForm.itemsPerRound} 
                onChange={e => setAuctionForm({ ...auctionForm, itemsPerRound: e.target.value })} 
              />
            </div>
            <div>
              <label style={styles.label}>1-й раунд (сек)</label>
              <input 
                style={styles.input} 
                type="number" 
                value={auctionForm.firstRoundDuration} 
                onChange={e => setAuctionForm({ ...auctionForm, firstRoundDuration: e.target.value })} 
              />
            </div>
            <div>
              <label style={styles.label}>Раунд (сек)</label>
              <input 
                style={styles.input} 
                type="number" 
                value={auctionForm.roundDuration} 
                onChange={e => setAuctionForm({ ...auctionForm, roundDuration: e.target.value })} 
              />
            </div>
          </div>
          
          <label style={styles.label}>Anti-snipe (сек)</label>
          <input 
            style={styles.input} 
            type="number" 
            value={auctionForm.antiSnipeSeconds} 
            onChange={e => setAuctionForm({ ...auctionForm, antiSnipeSeconds: e.target.value })} 
          />
          
          <button style={styles.btn} onClick={handleCreateAuction}>Create</button>
        </div>

        {/* список аукционов */}
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Auctions</h3>
          <ul style={styles.list}>
            {auctions.map(a => (
              <li 
                key={a._id} 
                style={{ 
                  ...styles.listItem, 
                  cursor: 'pointer', 
                  background: selectedAuction?._id === a._id ? '#e3f2fd' : '' 
                }} 
                onClick={() => setSelectedAuction(a)}
              >
                <strong>{a.title}</strong>
                <span style={{ 
                  ...styles.badge, 
                  ...(a.status === 'active' ? styles.badgeActive : 
                      a.status === 'completed' ? styles.badgeCompleted : styles.badgePending) 
                }}>
                  {a.status}
                </span>
                <div style={{ fontSize: 12, color: '#666' }}>
                  Round {a.currentRound}/{a.totalRounds} | {a.totalItems} items
                </div>
              </li>
            ))}
            {auctions.length === 0 && <li style={styles.listItem}>No auctions yet</li>}
          </ul>
        </div>

        {/* детали аукциона */}
        {selectedAuction && (
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>{selectedAuction.title}</h3>
            
            {activeRound && (
              <>
                <div style={styles.timer}>{timeLeft}</div>
                <div style={{ textAlign: 'center', marginBottom: 12 }}>
                  Round {activeRound.roundNumber} | {activeRound.itemsCount} items
                </div>
              </>
            )}

            {selectedAuction.status === 'completed' && (
              <div style={{ textAlign: 'center', padding: 20, background: '#f5f5f5', borderRadius: 4 }}>
                Auction completed!
              </div>
            )}

            {selectedUser && selectedAuction.status === 'active' && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
                  Min to win: {minBidToWin}⭐
                </div>
                <input 
                  style={styles.input} 
                  type="number" 
                  placeholder="Bid amount" 
                  value={bidAmount} 
                  onChange={e => setBidAmount(e.target.value)} 
                />
                <button style={styles.btn} onClick={handlePlaceBid}>Bid</button>
              </div>
            )}

            <h4>Leaderboard</h4>
            <div style={styles.leaderboard}>
              <ul style={styles.list}>
                {leaderboard.map((bid, i) => (
                  <li 
                    key={bid._id} 
                    style={{ 
                      ...styles.listItem, 
                      background: i < (activeRound?.itemsCount || 0) ? '#e8f5e9' : '' 
                    }}
                  >
                    <span style={styles.rank}>#{i + 1}</span>
                    <strong>{(bid.userId as any)?.username || '?'}</strong>: {bid.amount}⭐
                    {i < (activeRound?.itemsCount || 0) && (
                      <span style={{ ...styles.badge, ...styles.badgeActive }}>winning</span>
                    )}
                  </li>
                ))}
                {leaderboard.length === 0 && <li style={styles.listItem}>No bids yet</li>}
              </ul>
            </div>

            <h4>Rounds</h4>
            <ul style={styles.list}>
              {selectedAuction.rounds?.map((r: any) => (
                <li key={r.roundNumber} style={styles.listItem}>
                  Round {r.roundNumber}
                  <span style={{ 
                    ...styles.badge, 
                    ...(r.status === 'active' ? styles.badgeActive : 
                        r.status === 'completed' ? styles.badgeCompleted : styles.badgePending) 
                  }}>
                    {r.status}
                  </span>
                  {r.winners?.length > 0 && (
                    <span style={{ fontSize: 12, color: '#666' }}> ({r.winners.length} winners)</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
