import { AlertTriangle, Calendar, Kanban, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar.jsx';
import { CommentSection } from '../components/CommentSection.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Modal } from '../components/Modal.jsx';
import { PriorityText, StatusText } from '../components/StatusText.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import api, { extractErrorMessage } from '../services/api.js';
import { formatDate, isTaskOverdue } from '../utils/formatters.js';

const COLUMNS = ['To Do', 'In Progress', 'In Review', 'Completed'];

export function KanbanBoardPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('All');
  const [loading, setLoading] = useState(true);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [detailTask, setDetailTask] = useState(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        api.get('/tasks', { params: { sort: 'dueDate_asc' } }),
        api.get('/projects'),
      ]);
      setTasks(tasksRes.data.tasks || []);
      setProjects(projectsRes.data.projects || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load Kanban board'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const filteredTasks = useMemo(() => {
    if (selectedProject === 'All') return tasks;
    return tasks.filter((t) => String(t.project?._id) === String(selectedProject));
  }, [tasks, selectedProject]);

  const moveTaskToStatus = async (taskId, newStatus) => {
    const existing = tasks.find((t) => t._id === taskId);
    if (!existing || existing.status === newStatus) return;

    const previousStatus = existing.status;
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
    );
    if (detailTask?._id === taskId) {
      setDetailTask((prev) => (prev ? { ...prev, status: newStatus } : prev));
    }

    try {
      const res = await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
      showToast(`Moved ${existing.issueKey} to ${newStatus}`);
    } catch (err) {
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: previousStatus } : t))
      );
      showToast(extractErrorMessage(err, 'Could not move task'), 'error');
    }
  };

  const handleDrop = async (columnStatus) => {
    setDragOverColumn(null);
    if (!draggedTaskId) return;
    await moveTaskToStatus(draggedTaskId, columnStatus);
    setDraggedTaskId(null);
  };

  return (
    <AppLayout
      breadcrumbs={['Kanban Board']}
      headerAction={
        isAdmin ? (
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Task</span>
          </Link>
        ) : null
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Kanban Board</h1>
            <p className="mt-1 text-sm text-slate-500">
              Drag cards across columns or use the status selector on each card to update progress.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="kanban-project" className="text-xs font-medium text-slate-600">
              Project:
            </label>
            <select
              id="kanban-project"
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="All">All Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {COLUMNS.map((col) => (
              <div key={col} className="h-96 rounded-lg border border-slate-200 bg-white animate-pulse" />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            icon={Kanban}
            title="No tasks on the board"
            description="Create tasks in a project or switch your project filter to populate columns."
            action={
              <Link
                to="/tasks"
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <span>Go to Tasks</span>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
            {COLUMNS.map((columnStatus) => {
              const columnTasks = filteredTasks.filter((t) => t.status === columnStatus);
              const isDropTarget = dragOverColumn === columnStatus;

              return (
                <section
                  key={columnStatus}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverColumn(columnStatus);
                  }}
                  onDragLeave={() => setDragOverColumn(null)}
                  onDrop={() => handleDrop(columnStatus)}
                  className={`rounded-lg border p-3.5 min-h-[420px] transition-colors ${
                    isDropTarget
                      ? 'border-indigo-400 bg-indigo-50/50'
                      : 'border-slate-200 bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between px-1 pb-3 mb-3 border-b border-slate-200">
                    <StatusText status={columnStatus} />
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      {columnTasks.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {columnTasks.length === 0 ? (
                      <p className="py-10 text-center text-xs text-slate-400">
                        No tasks in {columnStatus}
                      </p>
                    ) : (
                      columnTasks.map((task) => {
                        const overdue = isTaskOverdue(task);
                        return (
                          <article
                            key={task._id}
                            draggable
                            onDragStart={() => setDraggedTaskId(task._id)}
                            onDragEnd={() => {
                              setDraggedTaskId(null);
                              setDragOverColumn(null);
                            }}
                            className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs hover:border-slate-300 transition-colors cursor-grab active:cursor-grabbing"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-mono font-semibold text-slate-600">
                                {task.issueKey}
                              </span>
                              <PriorityText level={task.priority} />
                            </div>

                            <button
                              type="button"
                              onClick={() => setDetailTask(task)}
                              className="mt-2 block text-left text-sm font-semibold text-slate-900 hover:text-indigo-600 transition-colors leading-snug"
                            >
                              {task.title}
                            </button>

                            <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500">
                              <span className="truncate">{task.project?.name}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`inline-flex items-center gap-1 font-mono tabular-nums shrink-0 ${
                                  overdue ? 'text-red-700 font-semibold' : ''
                                }`}
                              >
                                {overdue ? (
                                  <AlertTriangle className="h-3 w-3" />
                                ) : (
                                  <Calendar className="h-3 w-3" />
                                )}
                                {formatDate(task.dueDate)}
                              </span>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                              {task.assignee ? (
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Avatar
                                    name={task.assignee.name}
                                    color={task.assignee.avatarColor}
                                    size="sm"
                                  />
                                  <span className="text-xs text-slate-600 truncate">
                                    {task.assignee.name}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">Unassigned</span>
                              )}

                              <select
                                aria-label={`Move ${task.issueKey} to column`}
                                value={task.status}
                                onChange={(e) => moveTaskToStatus(task._id, e.target.value)}
                                className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
                              >
                                {COLUMNS.map((col) => (
                                  <option key={col} value={col}>
                                    {col}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={detailTask ? `${detailTask.issueKey} — ${detailTask.title}` : ''}
        subtitle={detailTask?.project?.name}
        maxWidth="max-w-2xl"
      >
        {detailTask && (
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-200">
              <StatusText status={detailTask.status} />
              <span aria-hidden="true">·</span>
              <PriorityText level={detailTask.priority} />
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Due {formatDate(detailTask.dueDate)}</span>
              <span aria-hidden="true">·</span>
              <span>Assignee: {detailTask.assignee?.name || 'Unassigned'}</span>
            </div>

            <p className="mt-4 text-sm text-slate-700 whitespace-pre-wrap">
              {detailTask.description || 'No additional description provided.'}
            </p>

            <div className="mt-4 flex items-center gap-3">
              <label htmlFor="kanban-detail-status" className="text-xs font-semibold text-slate-600">
                Move Column:
              </label>
              <select
                id="kanban-detail-status"
                value={detailTask.status}
                onChange={(e) => moveTaskToStatus(detailTask._id, e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
              >
                {COLUMNS.map((st) => (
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
