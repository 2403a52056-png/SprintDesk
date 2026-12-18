import { Calendar, Edit2, FolderKanban, Plus, Search, Trash2, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Modal } from '../components/Modal.jsx';
import { StatusText } from '../components/StatusText.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import api, { extractErrorMessage } from '../services/api.js';
import { formatDate, toDateInputValue } from '../utils/formatters.js';

const PROJECT_STATUSES = ['All', 'Planning', 'Active', 'On Hold', 'Completed'];

export function ProjectsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    startDate: '',
    deadline: '',
    status: 'Active',
    members: [],
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, usersRes] = await Promise.all([api.get('/projects'), api.get('/users')]);
      setProjects(projRes.data.projects || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load projects'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    const today = new Date().toISOString().split('T')[0];
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
    setEditingProject(null);
    setForm({
      name: '',
      key: '',
      description: '',
      startDate: today,
      deadline: nextMonth,
      status: 'Active',
      members: [],
    });
    setModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      key: project.key,
      description: project.description,
      startDate: toDateInputValue(project.startDate),
      deadline: toDateInputValue(project.deadline),
      status: project.status,
      members: (project.members || []).map((m) => m._id || m),
    });
    setModalOpen(true);
  };

  const toggleMember = (userId) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.includes(userId)
        ? prev.members.filter((id) => id !== userId)
        : [...prev.members, userId],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingProject) {
        await api.put(`/projects/${editingProject._id}`, form);
        showToast('Project updated');
      } else {
        await api.post('/projects', form);
        showToast('Project created');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save project'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project) => {
    try {
      await api.delete(`/projects/${project._id}`);
      showToast(`Deleted project ${project.name}`);
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete project'), 'error');
    }
  };

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [projects, statusFilter, search]);

  return (
    <AppLayout
      breadcrumbs={['Projects']}
      headerAction={
        isAdmin ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </button>
        ) : null
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage engineering initiatives, delivery deadlines, and project membership.
            </p>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by name, key, or scope..."
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {PROJECT_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-56 rounded-lg border border-slate-200 bg-white animate-pulse" />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title={projects.length === 0 ? 'No projects yet' : 'No matching projects'}
            description={
              projects.length === 0
                ? isAdmin
                  ? 'Create your first project to begin assigning tasks and tracking bugs.'
                  : 'You have not been added to any projects yet. Contact your workspace Admin.'
                : 'Try adjusting your search query or status filter.'
            }
            action={
              projects.length === 0 && isAdmin ? (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create First Project</span>
                </button>
              ) : null
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredProjects.map((project) => (
              <article
                key={project._id}
                className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-indigo-700">{project.key}</span>
                        <span aria-hidden="true">·</span>
                        <StatusText status={project.status} />
                      </div>
                      <Link
                        to={`/projects/${project._id}`}
                        className="mt-1.5 block text-lg font-semibold text-slate-900 hover:text-indigo-600 transition-colors truncate"
                      >
                        {project.name}
                      </Link>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(project)}
                          title="Edit project"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(project)}
                          title="Delete project"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-2 text-sm text-slate-600 line-clamp-2">{project.description}</p>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Delivery progress</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {project.stats?.completedTasks ?? 0}/{project.stats?.totalTasks ?? 0} tasks (
                        {project.stats?.progress ?? 0}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${project.stats?.progress ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>Due {formatDate(project.deadline)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-1.5">
                      {(project.members || []).slice(0, 3).map((m) => (
                        <Avatar key={m._id} name={m.name} color={m.avatarColor} size="sm" />
                      ))}
                    </div>
                    {(project.members || []).length > 3 && (
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        +{project.members.length - 3}
                      </span>
                    )}
                    <Link
                      to={`/projects/${project._id}`}
                      className="ml-2 text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProject ? `Edit ${editingProject.name}` : 'Create New Project'}
        subtitle="Define project timeline, key prefix, and team members."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Project name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Cloud Gateway v2"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Key</label>
              <input
                type="text"
                required
                maxLength={8}
                value={form.key}
                onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
                placeholder="CGW"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Summarize project objectives and deliverables..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Start date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Deadline</label>
              <input
                type="date"
                required
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                <option value="Planning">Planning</option>
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <Users className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-700">Project Members</span>
            </div>
            <div className="max-h-40 overflow-y-auto rounded-md border border-slate-200 divide-y divide-slate-100">
              {users.map((member) => {
                const checked = form.members.includes(member._id);
                return (
                  <label
                    key={member._id}
                    className="flex items-center justify-between px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(member._id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                      />
                      <span className="font-medium text-slate-800 truncate">{member.name}</span>
                      <span className="text-xs text-slate-400 truncate">{member.role}</span>
                    </div>
                  </label>
                );
              })}
            </div>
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
              {saving ? 'Saving...' : editingProject ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
