import {
  AlertTriangle,
  ArrowRight,
  Bug,
  CheckCircle2,
  Clock,
  Database,
  FolderKanban,
  Plus,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar.jsx';
import { CommentSection } from '../components/CommentSection.jsx';
import { Modal } from '../components/Modal.jsx';
import { PriorityText, StatusText } from '../components/StatusText.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import api, { extractErrorMessage } from '../services/api.js';
import { formatDate, isTaskOverdue } from '../utils/formatters.js';

const STATUS_COLORS = {
  'To Do': '#94A3B8',
  'In Progress': '#4F46E5',
  'In Review': '#D97706',
  Completed: '#16A34A',
};

const PRIORITY_COLORS = {
  Low: '#94A3B8',
  Medium: '#4F46E5',
  High: '#D97706',
  Critical: '#DC2626',
};

const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];
const BUG_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [devPassword, setDevPassword] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [selectedTask, setSelectedTask] = useState(null);
  const [selectedBug, setSelectedBug] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/stats');
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard statistics'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSeedWorkspace = async (e) => {
    e.preventDefault();
    if (devPassword && devPassword.length < 6) {
      showToast('Developer password must be at least 6 characters', 'error');
      return;
    }
    setSeeding(true);
    try {
      await api.post('/dashboard/seed', {
        developerPassword: devPassword || undefined,
      });
      showToast('Full demo projects, tasks, bugs, and comments loaded');
      setSeedModalOpen(false);
      setDevPassword('');
      await loadDashboard();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not populate workspace'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleTaskStatusUpdate = async (taskId, nextStatus) => {
    try {
      const res = await api.patch(`/tasks/${taskId}/status`, { status: nextStatus });
      setSelectedTask(res.data.task);
      showToast(`Task updated to ${nextStatus}`);
      await loadDashboard();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update task status'), 'error');
    }
  };

  const handleBugStatusUpdate = async (bugId, nextStatus) => {
    try {
      const res = await api.put(`/bugs/${bugId}`, { status: nextStatus });
      setSelectedBug(res.data.bug);
      showToast(`Bug updated to ${nextStatus}`);
      await loadDashboard();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update bug status'), 'error');
    }
  };

  const stats = data?.stats || {};
  const tasksByStatus = data?.charts?.tasksByStatus || [];
  const tasksByPriority = data?.charts?.tasksByPriority || [];
  const projectProgress = data?.charts?.projectProgress || [];
  const maxPriorityCount = Math.max(1, ...tasksByPriority.map((p) => p.count));

  return (
    <AppLayout
      breadcrumbs={['Dashboard']}
      headerAction={
        isAdmin ? (
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </Link>
        ) : (
          <Link
            to="/bugs"
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Bug className="h-3.5 w-3.5" />
            <span>Report Bug</span>
          </Link>
        )
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Engineering Overview
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Signed in as {user?.name} ({user?.role}). Click any task, bug, or project row to inspect details.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadDashboard}
              className="font-medium underline hover:text-red-900 whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-24 rounded-lg border border-slate-200 bg-white animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {stats.totalProjects === 0 && isAdmin && (
              <div className="rounded-lg border border-indigo-200 bg-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Your SprintDesk workspace is ready
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                    Create your first software project from scratch, or populate 4 demo projects,
                    12 tasks, 5 bug reports, and developer team accounts to present immediately.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSeedModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <Database className="h-4 w-4 text-indigo-600" />
                    <span>Load Demo Data</span>
                  </button>
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create Project</span>
                  </Link>
                </div>
              </div>
            )}

            {/* Primary KPI grid (9 real MongoDB metrics) */}
            <section aria-label="Workspace metrics" className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Total Projects</span>
                  <FolderKanban className="h-4 w-4 text-indigo-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                  {stats.totalProjects ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {stats.openBugs ?? 0} open bugs tracked
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Total Tasks</span>
                  <CheckCircle2 className="h-4 w-4 text-slate-500" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                  {stats.totalTasks ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {stats.completedTasks ?? 0} completed · {stats.pendingTasks ?? 0} to do
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Completion Rate</span>
                  <span className="font-mono text-xs text-emerald-700 tabular-nums">
                    {stats.taskCompletionPercentage ?? 0}%
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                  {stats.taskCompletionPercentage ?? 0}%
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${stats.taskCompletionPercentage ?? 0}%` }}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Active & Overdue</span>
                  <Clock className="h-4 w-4 text-amber-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                  {stats.inProgressTasks ?? 0}
                  <span className="text-sm font-medium text-slate-500 ml-1.5">in progress</span>
                </p>
                <p className="mt-1 text-xs text-red-700 font-medium tabular-nums">
                  {stats.overdueTasks ?? 0} overdue tasks
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 col-span-2 sm:col-span-1">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Priority & Team</span>
                  <Users className="h-4 w-4 text-indigo-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                  {stats.highPriorityTasks ?? 0}
                  <span className="text-sm font-medium text-slate-500 ml-1.5">high/critical</span>
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {stats.totalTeamMembers ?? 0} team members
                </p>
              </div>
            </section>

            {/* Charts */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Chart 1: Tasks by Status */}
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-slate-900">Tasks by Status</h2>
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {stats.totalTasks ?? 0} total
                  </span>
                </div>

                <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex mb-5">
                  {tasksByStatus.map((item) => {
                    const pct =
                      stats.totalTasks > 0 ? (item.count / stats.totalTasks) * 100 : 0;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={item.status}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: STATUS_COLORS[item.status] || '#64748B',
                        }}
                        title={`${item.status}: ${item.count}`}
                      />
                    );
                  })}
                </div>

                <div className="space-y-3">
                  {tasksByStatus.map((item) => {
                    const pct =
                      stats.totalTasks > 0
                        ? Math.round((item.count / stats.totalTasks) * 100)
                        : 0;
                    return (
                      <div key={item.status} className="flex items-center justify-between text-sm">
                        <StatusText status={item.status} />
                        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                          <span className="text-slate-900 font-semibold">{item.count}</span>
                          <span className="text-slate-400 w-9 text-right">{pct}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 2: Tasks by Priority */}
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-slate-900">Tasks by Priority</h2>
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {stats.highPriorityTasks ?? 0} urgent open
                  </span>
                </div>

                <div className="space-y-3.5 pt-1">
                  {tasksByPriority.map((item) => {
                    const widthPct = Math.round((item.count / maxPriorityCount) * 100);
                    return (
                      <div key={item.priority} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <PriorityText level={item.priority} />
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {item.count}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${item.count > 0 ? Math.max(widthPct, 6) : 0}%`,
                              backgroundColor: PRIORITY_COLORS[item.priority] || '#4F46E5',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 3: Project Progress */}
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-slate-900">Project Progress</h2>
                  <Link
                    to="/projects"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                  >
                    <span>View all</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                {projectProgress.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No projects created yet.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {projectProgress.slice(0, 5).map((proj) => (
                      <div key={proj._id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <Link
                            to={`/projects/${proj._id}`}
                            className="font-medium text-slate-900 hover:text-indigo-600 truncate"
                          >
                            <span className="font-mono text-slate-400 mr-1.5">{proj.key}</span>
                            {proj.name}
                          </Link>
                          <span className="font-mono text-slate-700 tabular-nums shrink-0">
                            {proj.completedTasks}/{proj.totalTasks} ({proj.progress}%)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-600 transition-all"
                              style={{ width: `${proj.progress}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                            {formatDate(proj.deadline)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Recent activity lists (clickable to inspect full details + comments) */}
            <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                  <h2 className="text-sm font-semibold text-slate-900">Recent Tasks</h2>
                  <Link
                    to="/tasks"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Open Tasks
                  </Link>
                </div>
                {(data?.recentTasks || []).length === 0 ? (
                  <p className="p-6 text-sm text-slate-500 text-center">No tasks logged yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {data.recentTasks.map((task) => {
                      const overdue = isTaskOverdue(task);
                      return (
                        <button
                          key={task._id}
                          type="button"
                          onClick={() => setSelectedTask(task)}
                          className="w-full text-left px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span className="font-mono font-medium text-slate-700">
                                {task.issueKey}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{task.project?.name}</span>
                              {overdue && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-red-600 font-medium inline-flex items-center gap-1">
                                    <AlertTriangle className="h-3 w-3" />
                                    Overdue
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                              {task.title}
                            </p>
                          </div>
                          <div className="flex items-center gap-4 shrink-0">
                            <StatusText status={task.status} />
                            {task.assignee ? (
                              <Avatar
                                name={task.assignee.name}
                                color={task.assignee.avatarColor}
                                size="sm"
                              />
                            ) : (
                              <span className="text-xs text-slate-400">Unassigned</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                  <h2 className="text-sm font-semibold text-slate-900">Recent Bug Reports</h2>
                  <Link
                    to="/bugs"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Open Bug Tracker
                  </Link>
                </div>
                {(data?.recentBugs || []).length === 0 ? (
                  <p className="p-6 text-sm text-slate-500 text-center">No bugs reported yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {data.recentBugs.map((bug) => (
                      <button
                        key={bug._id}
                        type="button"
                        onClick={() => setSelectedBug(bug)}
                        className="w-full text-left px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-medium text-slate-700">
                              {bug.issueKey}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{bug.project?.name}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{formatDate(bug.createdAt)}</span>
                          </div>
                          <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                            {bug.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          <PriorityText level={bug.severity} />
                          <StatusText status={bug.status} />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>

      {/* Task Details Modal from Dashboard */}
      <Modal
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask ? `${selectedTask.issueKey} — ${selectedTask.title}` : ''}
        subtitle={selectedTask?.project?.name}
        maxWidth="max-w-2xl"
      >
        {selectedTask && (
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-200">
              <StatusText status={selectedTask.status} />
              <span aria-hidden="true">·</span>
              <PriorityText level={selectedTask.priority} />
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Due {formatDate(selectedTask.dueDate)}</span>
              <span aria-hidden="true">·</span>
              <span>Assignee: {selectedTask.assignee?.name || 'Unassigned'}</span>
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Description</h3>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">
                {selectedTask.description || 'No additional description provided.'}
              </p>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <label htmlFor="dash-task-status" className="text-xs font-semibold text-slate-600">
                Update Status:
              </label>
              <select
                id="dash-task-status"
                value={selectedTask.status}
                onChange={(e) => handleTaskStatusUpdate(selectedTask._id, e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
              >
                {TASK_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <CommentSection targetType="Task" targetId={selectedTask._id} />
          </div>
        )}
      </Modal>

      {/* Bug Details Modal from Dashboard */}
      <Modal
        open={Boolean(selectedBug)}
        onClose={() => setSelectedBug(null)}
        title={selectedBug ? `${selectedBug.issueKey} — ${selectedBug.title}` : ''}
        subtitle={selectedBug?.project?.name}
        maxWidth="max-w-2xl"
      >
        {selectedBug && (
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-200">
              <StatusText status={selectedBug.status} />
              <span aria-hidden="true">·</span>
              <PriorityText level={selectedBug.severity} />
              <span aria-hidden="true">·</span>
              <span>Assignee: {selectedBug.assignee?.name || 'Unassigned'}</span>
              {selectedBug.reporter?.name && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Reporter: {selectedBug.reporter.name}</span>
                </>
              )}
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">Issue Description</h3>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedBug.description}</p>
              </div>

              {selectedBug.stepsToReproduce && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-1">Steps to Reproduce</h3>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap bg-slate-50 rounded-md border border-slate-200 p-3 font-mono text-xs">
                    {selectedBug.stepsToReproduce}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-3">
                <label htmlFor="dash-bug-status" className="text-xs font-semibold text-slate-600">
                  Resolution Status:
                </label>
                <select
                  id="dash-bug-status"
                  value={selectedBug.status}
                  onChange={(e) => handleBugStatusUpdate(selectedBug._id, e.target.value)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
                >
                  {BUG_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <CommentSection targetType="Bug" targetId={selectedBug._id} />
          </div>
        )}
      </Modal>

      <Modal
        open={seedModalOpen}
        onClose={() => setSeedModalOpen(false)}
        title="Load Demo SprintDesk Workspace"
        subtitle="Creates 4 demo projects, 12 tasks, 5 bug reports, and team comments in MongoDB."
      >
        <form onSubmit={handleSeedWorkspace} className="space-y-4">
          <p className="text-sm text-slate-600">
            Optionally enter a temporary password below to also provision demo Developer email
            accounts (<span className="font-mono text-xs">aarav.dev@sprintdesk.io</span>,{' '}
            <span className="font-mono text-xs">maya.dev@sprintdesk.io</span>,{' '}
            <span className="font-mono text-xs">karthik.qa@sprintdesk.io</span>) so you can present
            both Admin and Developer views.
          </p>
          <div>
            <label htmlFor="seed-dev-pass" className="block text-sm font-medium text-slate-700 mb-1.5">
              Demo developer password <span className="text-slate-400 font-normal">(optional, min 6 chars)</span>
            </label>
            <input
              id="seed-dev-pass"
              type="password"
              value={devPassword}
              onChange={(e) => setDevPassword(e.target.value)}
              placeholder="Leave blank to assign demo tasks to existing team"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSeedModalOpen(false)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={seeding}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {seeding ? 'Populating...' : 'Populate Workspace'}
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
