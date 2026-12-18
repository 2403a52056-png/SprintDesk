import { ArrowLeft, Bug, Calendar, CheckSquare, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar.jsx';
import { CommentSection } from '../components/CommentSection.jsx';
import { Modal } from '../components/Modal.jsx';
import { PriorityText, StatusText } from '../components/StatusText.jsx';
import { useToast } from '../hooks/useToast.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import api, { extractErrorMessage } from '../services/api.js';
import { formatDate } from '../utils/formatters.js';

const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];
const BUG_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function ProjectDetailsPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [bugs, setBugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedTask, setSelectedTask] = useState(null);
  const [selectedBug, setSelectedBug] = useState(null);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data.project);
      setTasks(res.data.tasks || []);
      setBugs(res.data.bugs || []);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not load project details');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const handleTaskStatusUpdate = async (taskId, nextStatus) => {
    try {
      const res = await api.patch(`/tasks/${taskId}/status`, { status: nextStatus });
      const updated = res.data.task;
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      setSelectedTask(updated);
      showToast(`Task updated to ${nextStatus}`);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update task status'), 'error');
    }
  };

  const handleBugStatusUpdate = async (bugId, nextStatus) => {
    try {
      const res = await api.put(`/bugs/${bugId}`, { status: nextStatus });
      const updated = res.data.bug;
      setBugs((prev) => prev.map((b) => (b._id === bugId ? updated : b)));
      setSelectedBug(updated);
      showToast(`Bug updated to ${nextStatus}`);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update bug status'), 'error');
    }
  };

  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <AppLayout
      breadcrumbs={[
        { label: 'Projects', to: '/projects' },
        project ? project.name : 'Project Details',
      ]}
      headerAction={
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Manage Tasks</span>
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <div className="h-40 rounded-lg border border-slate-200 bg-white animate-pulse" />
          <div className="h-64 rounded-lg border border-slate-200 bg-white animate-pulse" />
        </div>
      ) : error || !project ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-red-600 font-medium">{error || 'Project not found'}</p>
          <Link
            to="/projects"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Projects</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-indigo-700">{project.key}</span>
                  <span aria-hidden="true">·</span>
                  <StatusText status={project.status} />
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(project.startDate)} – {formatDate(project.deadline)}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
                <p className="text-sm text-slate-600 leading-relaxed">{project.description}</p>
              </div>

              <div className="w-full lg:w-64 shrink-0 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Completion</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {progress}% ({completedCount}/{tasks.length})
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 pt-1">
                  Owner: <span className="font-medium text-slate-800">{project.owner?.name}</span>
                </p>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <h2 className="text-xs font-semibold text-slate-500 mb-3">
                Assigned Team ({project.members?.length || 0})
              </h2>
              <div className="flex flex-wrap gap-3">
                {(project.members || []).map((member) => (
                  <div
                    key={member._id}
                    className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-1.5 text-xs"
                  >
                    <Avatar name={member.name} color={member.avatarColor} size="sm" />
                    <div>
                      <span className="font-medium text-slate-900">{member.name}</span>
                      <span className="text-slate-400 ml-1.5">· {member.role}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900 tabular-nums">
                    Tasks ({tasks.length})
                  </h2>
                </div>
                <Link to="/kanban" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
                  Open Kanban
                </Link>
              </div>
              {tasks.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">No tasks in this project yet.</p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {tasks.map((task) => (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => setSelectedTask(task)}
                      className="w-full text-left px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-700">{task.issueKey}</span>
                          <span aria-hidden="true">·</span>
                          <PriorityText level={task.priority} />
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">Due {formatDate(task.dueDate)}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 truncate mt-0.5">{task.title}</p>
                      </div>
                      <StatusText status={task.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <Bug className="h-4 w-4 text-rose-600" />
                  <h2 className="text-sm font-semibold text-slate-900 tabular-nums">
                    Bug Reports ({bugs.length})
                  </h2>
                </div>
                <Link to="/bugs" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
                  Bug Tracker
                </Link>
              </div>
              {bugs.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">No bugs logged for this project.</p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {bugs.map((bug) => (
                    <button
                      key={bug._id}
                      type="button"
                      onClick={() => setSelectedBug(bug)}
                      className="w-full text-left px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-700">{bug.issueKey}</span>
                          <span aria-hidden="true">·</span>
                          <PriorityText level={bug.severity} />
                        </div>
                        <p className="text-sm font-medium text-slate-900 truncate mt-0.5">{bug.title}</p>
                      </div>
                      <StatusText status={bug.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Task Detail Modal */}
      <Modal
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask ? `${selectedTask.issueKey} — ${selectedTask.title}` : ''}
        subtitle={project?.name}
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
            <p className="mt-4 text-sm text-slate-700 whitespace-pre-wrap">
              {selectedTask.description || 'No description provided.'}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <label htmlFor="proj-task-status" className="text-xs font-semibold text-slate-600">
                Update Status:
              </label>
              <select
                id="proj-task-status"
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

      {/* Bug Detail Modal */}
      <Modal
        open={Boolean(selectedBug)}
        onClose={() => setSelectedBug(null)}
        title={selectedBug ? `${selectedBug.issueKey} — ${selectedBug.title}` : ''}
        subtitle={project?.name}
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
            </div>
            <div className="mt-4 space-y-3">
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedBug.description}</p>
              {selectedBug.stepsToReproduce && (
                <p className="text-xs font-mono text-slate-700 whitespace-pre-wrap bg-slate-50 rounded-md border border-slate-200 p-3">
                  {selectedBug.stepsToReproduce}
                </p>
              )}
              <div className="flex items-center gap-3 pt-1">
                <label htmlFor="proj-bug-status" className="text-xs font-semibold text-slate-600">
                  Resolution Status:
                </label>
                <select
                  id="proj-bug-status"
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
    </AppLayout>
  );
}
