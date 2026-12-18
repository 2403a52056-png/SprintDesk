import {
  AlertTriangle,
  CheckSquare,
  Edit2,
  MessageSquare,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Avatar } from '../components/Avatar.jsx';
import { CommentSection } from '../components/CommentSection.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Modal } from '../components/Modal.jsx';
import { PriorityText, StatusText } from '../components/StatusText.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import api, { extractErrorMessage } from '../services/api.js';
import { formatDate, isTaskOverdue, toDateInputValue } from '../utils/formatters.js';

const STATUS_OPTIONS = ['To Do', 'In Progress', 'In Review', 'Completed'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

export function TasksPage() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    status: 'All',
    priority: 'All',
    assignee: 'All',
    overdue: false,
    sort: 'dueDate_asc',
  });

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    project: '',
    assignee: '',
    priority: 'Medium',
    status: 'To Do',
    dueDate: '',
  });

  const [detailTask, setDetailTask] = useState(null);

  const loadMeta = useCallback(async () => {
    try {
      const [projRes, userRes] = await Promise.all([api.get('/projects'), api.get('/users')]);
      setProjects(projRes.data.projects || []);
      setUsers(userRes.data.users || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load projects or team members'), 'error');
    }
  }, [showToast]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        sort: filters.sort,
      };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.status !== 'All') params.status = filters.status;
      if (filters.priority !== 'All') params.priority = filters.priority;
      if (filters.assignee !== 'All') params.assignee = filters.assignee;
      if (filters.overdue) params.overdue = 'true';

      const res = await api.get('/tasks', { params });
      setTasks(res.data.tasks || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load tasks'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTasks();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadTasks]);

  const openCreateModal = () => {
    const defaultDue = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    setEditingTask(null);
    setForm({
      title: '',
      description: '',
      project: projects[0]?._id || '',
      assignee: '',
      priority: 'Medium',
      status: 'To Do',
      dueDate: defaultDue,
    });
    setFormModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      project: task.project?._id || '',
      assignee: task.assignee?._id || '',
      priority: task.priority,
      status: task.status,
      dueDate: toDateInputValue(task.dueDate),
    });
    setFormModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!form.project) {
      showToast('Please select a project first', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        assignee: form.assignee || null,
      };
      if (editingTask) {
        await api.put(`/tasks/${editingTask._id}`, payload);
        showToast('Task updated');
      } else {
        await api.post('/tasks', payload);
        showToast('Task created');
      }
      setFormModalOpen(false);
      await loadTasks();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save task'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (taskId, nextStatus) => {
    try {
      const res = await api.patch(`/tasks/${taskId}/status`, { status: nextStatus });
      const updated = res.data.task;
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      if (detailTask && detailTask._id === taskId) {
        setDetailTask(updated);
      }
      showToast(`Status updated to ${nextStatus}`);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update status'), 'error');
    }
  };

  const handleDeleteTask = async (task) => {
    try {
      await api.delete(`/tasks/${task._id}`);
      showToast(`Deleted task ${task.issueKey}`);
      if (detailTask?._id === task._id) setDetailTask(null);
      await loadTasks();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete task'), 'error');
    }
  };

  return (
    <AppLayout
      breadcrumbs={['Tasks']}
      headerAction={
        isAdmin ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Task</span>
          </button>
        ) : null
      }
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, assign, and track sprint deliverables across projects.
          </p>
        </div>

        {/* Filter toolbar */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search by key, title, or description..."
                className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="All">All Priorities</option>
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by assignee"
              value={filters.assignee}
              onChange={(e) => setFilters({ ...filters, assignee: e.target.value })}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="All">All Assignees</option>
              <option value="Me">Assigned to Me ({user?.name})</option>
              <option value="Unassigned">Unassigned</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.overdue}
                onChange={(e) => setFilters({ ...filters, overdue: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
              />
              <span>Show overdue tasks only</span>
            </label>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>Sort by:</span>
              <select
                aria-label="Sort tasks"
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
              >
                <option value="dueDate_asc">Due Date (Soonest)</option>
                <option value="dueDate_desc">Due Date (Latest)</option>
                <option value="newest">Recently Created</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tasks table */}
        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-11 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks found"
            description="No tasks match your current filters, or no tasks have been created yet."
            action={
              isAdmin && projects.length > 0 ? (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Task</span>
                </button>
              ) : null
            }
          />
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Key</th>
                  <th className="py-3 px-4">Task & Project</th>
                  <th className="py-3 px-4">Assignee</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {tasks.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <tr key={task._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {task.issueKey}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <button
                          type="button"
                          onClick={() => setDetailTask(task)}
                          className="font-medium text-slate-900 hover:text-indigo-600 text-left block truncate max-w-full"
                        >
                          {task.title}
                        </button>
                        <p className="text-xs text-slate-500 truncate">{task.project?.name}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {task.assignee ? (
                          <div className="flex items-center gap-2">
                            <Avatar
                              name={task.assignee.name}
                              color={task.assignee.avatarColor}
                              size="sm"
                            />
                            <span className="text-xs font-medium text-slate-700">
                              {task.assignee.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <PriorityText level={task.priority} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Change status for ${task.issueKey}`}
                          value={task.status}
                          onChange={(e) => handleQuickStatusChange(task._id, e.target.value)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs tabular-nums">
                        <span className={overdue ? 'text-red-700 font-semibold inline-flex items-center gap-1' : 'text-slate-600'}>
                          {overdue && <AlertTriangle className="h-3.5 w-3.5" />}
                          {formatDate(task.dueDate)}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailTask(task)}
                            title="View details & comments"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                          >
                            <MessageSquare className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                title="Edit task"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task)}
                                title="Delete task"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingTask ? `Edit ${editingTask.issueKey}` : 'Create New Task'}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Task title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Implement password reset endpoint"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Acceptance criteria and implementation notes..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Project</label>
              <select
                required
                disabled={Boolean(editingTask)}
                value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 focus:border-indigo-600 focus:outline-none"
              >
                <option value="">Select project...</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.key} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Assign developer</label>
              <select
                value={form.assignee}
                onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Due date</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Task Details & Comments Modal */}
      <Modal
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={detailTask ? `${detailTask.issueKey} — ${detailTask.title}` : ''}
        subtitle={detailTask?.project?.name}
        maxWidth="max-w-2xl"
      >
        {detailTask && (
          <div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pb-4 border-b border-slate-200">
              <StatusText status={detailTask.status} />
              <span aria-hidden="true">·</span>
              <PriorityText level={detailTask.priority} />
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Due {formatDate(detailTask.dueDate)}</span>
              <span aria-hidden="true">·</span>
              <span>Assignee: {detailTask.assignee?.name || 'Unassigned'}</span>
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Description</h3>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">
                {detailTask.description || 'No additional description provided.'}
              </p>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <label htmlFor="detail-status" className="text-xs font-semibold text-slate-600">
                Update Status:
              </label>
              <select
                id="detail-status"
                value={detailTask.status}
                onChange={(e) => handleQuickStatusChange(detailTask._id, e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <CommentSection targetType="Task" targetId={detailTask._id} />
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
