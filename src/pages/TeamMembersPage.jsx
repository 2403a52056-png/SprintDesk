import { Plus, Shield, Trash2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Avatar } from '../components/Avatar.jsx';
import { Modal } from '../components/Modal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import api, { extractErrorMessage } from '../services/api.js';
import { formatDate } from '../utils/formatters.js';

export function TeamMembersPage() {
  const { user: currentUser, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Developer',
    jobTitle: '',
  });

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setMembers(res.data.users || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load team members'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/users', form);
      showToast(`Added ${form.name} to the team`);
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', role: 'Developer', jobTitle: '' });
      await loadMembers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to add team member'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (memberId, nextRole) => {
    try {
      await api.patch(`/users/${memberId}/role`, { role: nextRole });
      showToast(`Updated role to ${nextRole}`);
      await loadMembers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update role'), 'error');
    }
  };

  const handleRemoveMember = async (member) => {
    try {
      await api.delete(`/users/${member._id}`);
      showToast(`Removed ${member.name}`);
      await loadMembers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to remove team member'), 'error');
    }
  };

  return (
    <AppLayout
      breadcrumbs={['Team Members']}
      headerAction={
        isAdmin ? (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Member</span>
          </button>
        ) : null
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Team Members</h1>
            <p className="mt-1 text-sm text-slate-500">
              Engineering directory, workload distribution, and role-based access control.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <Users className="h-4 w-4 text-slate-400" />
            <span>{members.length} active members</span>
          </div>
        </div>

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Job Title</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Tasks Done</th>
                  <th className="py-3 px-4 text-right">Assigned Bugs</th>
                  <th className="py-3 px-4">Joined</th>
                  {isAdmin && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {members.map((member) => {
                  const isSelf = String(member._id) === String(currentUser?._id);
                  return (
                    <tr key={member._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={member.name} color={member.avatarColor} size="md" />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              {member.name}{' '}
                              {isSelf && <span className="text-xs text-slate-400 font-normal">(You)</span>}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{member.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{member.jobTitle || 'Engineer'}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isAdmin && !isSelf ? (
                          <select
                            aria-label={`Role for ${member.name}`}
                            value={member.role}
                            onChange={(e) => handleRoleChange(member._id, e.target.value)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
                          >
                            <option value="Admin">Admin</option>
                            <option value="Developer">Developer</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              member.role === 'Admin' ? 'text-indigo-700' : 'text-slate-700'
                            }`}
                          >
                            {member.role === 'Admin' && <Shield className="h-3.5 w-3.5" />}
                            {member.role}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {member.stats?.completedTasks ?? 0}/{member.stats?.totalTasks ?? 0}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {member.stats?.assignedBugs ?? 0}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDate(member.createdAt)}
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(member)}
                              title="Remove team member"
                              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Team Member"
        subtitle="Create a new Admin or Developer account in SprintDesk."
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Karthik Rao"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="karthik@company.com"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                <option value="Developer">Developer</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Job title</label>
              <input
                type="text"
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                placeholder="Backend Developer"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Initial password</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Adding...' : 'Add Team Member'}
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
