import React, { useEffect, useState } from 'react';
import axios from 'axios';
import BackButton from '../components/BackButton';

export default function PendingSignups() {
  const [pending, setPending] = useState([]);
  const [loadingPending, setLoadingPending] = useState(true);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userQuery, setUserQuery] = useState('');
  const [deletingUserId, setDeletingUserId] = useState(null);

  const fetchPending = async () => {
    setLoadingPending(true);
    try {
      const res = await axios.get('/api/pending-users');
      setPending(Array.isArray(res.data) ? res.data : (res.data.rows || []));
    } catch (err) {
      console.error('Failed to fetch pending users', err);
      setPending([]);
    } finally {
      setLoadingPending(false);
    }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await axios.get('/api/users');
      setUsers(Array.isArray(res.data) ? res.data : (res.data.rows || []));
    } catch (err) {
      console.error('Failed to fetch users', err);
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => { fetchPending(); fetchUsers(); }, []);

  const approve = async (id) => {
    try { await axios.post('/api/approve-user', { id }); await Promise.all([fetchPending(), fetchUsers()]); }
    catch (e) { console.error('Approve failed', e); }
  };

  const reject = async (id) => {
    try { await axios.post('/api/reject-user', { id }); await fetchPending(); }
    catch (e) { console.error('Reject failed', e); }
  };

  // Delete pending signup (admin) - removes the request
  const deletePending = async (id) => {
    try {
      await axios.post('/api/pending-users/delete', { id });
      // refresh pending list
      await fetchPending();
    } catch (e) {
      console.error('Delete pending failed', e);
    }
  };

  // Delete active user (admin) - removes a user account
  const deleteUser = async (id) => {
    if (!window.confirm('Remove this user and revoke their credentials? This action can be reversed by re-creating the account.')) return;
    setDeletingUserId(id);
    try {
  const payload = { id: typeof id === 'number' ? id : Number(id) };
  const API_BASE = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '');
  const url = `${API_BASE}/api/users/delete`;
      console.log('Deleting user', payload);
      let res;
      try {
        res = await axios.delete(`${API_BASE}/api/users/${payload.id}`);
      } catch (e) {
        if (e && e.response && e.response.status === 404) {
          console.warn('DELETE endpoint returned 404, falling back to POST /api/users/delete');
          try {
            res = await axios.post(`${API_BASE}/api/users/delete`, payload);
          } catch (e2) {
            res = await axios.post('/api/users/delete', payload);
          }
        } else {
          throw e;
        }
      }

      if (res && (res.data && res.data.ok === true || (res.status >= 200 && res.status < 300))) {
        await fetchUsers();
      } else {
        throw new Error((res && res.data && (res.data.error || res.data.message)) || 'Unexpected server response');
      }
      // Optionally, show a quick notification
      // alert('User removed');
    } catch (e) {
      console.error('Delete user failed', e);
      const serverMsg = e && e.response && (e.response.data && (e.response.data.error || e.response.data.message))
        ? (e.response.data.error || e.response.data.message)
        : (e.message || String(e));
      window.alert('Failed to remove user: ' + serverMsg + '\n(See console Network tab for full request/response)');
    } finally {
      setDeletingUserId(null);
    }
  };

  const filteredUsers = users.filter(u => {
    if (!userQuery) return true;
    const q = userQuery.toLowerCase();
    return (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen p-8 bg-gradient-to-br from-[#1A1A2E] via-[#16213E] to-[#0F3460] text-white">
      <div className="max-w-5xl mx-auto mb-6 flex items-center">
        <BackButton className="mr-4 bg-[#16213E] border border-[#00ADB5] text-[#00ADB5] px-3 py-1 rounded hover:bg-[#0f2a3a]">← Back</BackButton>
        <h1 className="text-xl font-bold text-white">Admin — Pending Signups</h1>
      </div>
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-2xl font-bold text-[#00ADB5] mb-4">Pending Signup Requests</h2>
          {loadingPending ? <div className="text-sm text-[#B8C1EC]">Loading...</div> : (
            pending.length === 0 ? (
              <div className="text-sm text-[#B8C1EC]">No pending signups.</div>
            ) : (
              <ul className="space-y-3">
                {pending.map(u => (
                  <li key={u.id} className="bg-[#16213E] rounded-xl p-4 flex items-center justify-between border border-[#00ADB5]">
                    <div>
                      <div className="font-semibold">{u.name || u.username || '(no name)'}</div>
                      <div className="text-xs text-[#B8C1EC]">{u.email}</div>
                      <div className="text-xs text-[#9AA6D6]">{u.requested_at ? new Date(u.requested_at).toLocaleString() : ''}</div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => approve(u.id)} className="bg-green-500 hover:bg-green-600 px-3 py-1 rounded text-xs">Approve</button>
                      <button onClick={() => reject(u.id)} className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded text-xs">Reject</button>
                      <button onClick={() => deletePending(u.id)} className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-xs text-white">Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>

        <div>
          <h2 className="text-2xl font-bold text-[#00ADB5] mb-4">Active Users</h2>
          <div className="mb-3">
            <input value={userQuery} onChange={e => setUserQuery(e.target.value)} placeholder="Search users by name or email" className="w-full px-3 py-2 rounded bg-[#16213E] border border-[#00ADB5]" />
          </div>
          {loadingUsers ? <div className="text-sm text-[#B8C1EC]">Loading users...</div> : (
            filteredUsers.length === 0 ? (
              <div className="text-sm text-[#B8C1EC]">No users found.</div>
            ) : (
              <ul className="space-y-2">
                {filteredUsers.map(u => (
                  <li key={u.id} className="bg-[#16213E] rounded-xl p-3 flex items-center justify-between border border-[#00ADB5]">
                    <div>
                      <div className="font-semibold text-sm"><a href={`mailto:${u.email}`} className="text-[#00ADB5] hover:underline">{u.email}</a></div>
                      <div className="text-xs text-[#B8C1EC]">{u.name || '(no name)'}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-[#9AA6D6]">{u.role || 'user'}</div>
                      <button
                        onClick={() => deleteUser(u.id)}
                        disabled={deletingUserId === u.id}
                        className="text-xs bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded"
                      >
                        {deletingUserId === u.id ? 'Removing...' : 'Remove'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      </div>
    </div>
  );
}
