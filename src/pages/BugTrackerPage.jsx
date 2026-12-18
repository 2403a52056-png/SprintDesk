import { Bug, MessageSquare, Plus, Search, Trash2 } from 'lucide-react';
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
import { formatDate } from '../utils/formatters.js';

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const BUG_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function BugTrackerPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    severity: 'All',
    status: 'All',
  });

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    stepsToReproduce: '',
    project: '',
    severity: 'Medium',
    assignee: '',
  });

  const [detailBug, setDetailBug] = useState(null);

  const loadMeta = useCallback(async () => {
    try {
      const [projRes, usersRes] = await Promise.all([api.get('/projects'), api.get('/users')]);
      setProjects(projRes.data.projects || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load projects'), 'error');
    }
  }, [showToast]);

  const loadBugs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.severity !== 'All') params.severity = filters.severity;
      if (filters.status !== 'All') params.status = filters.status;
      const res = await api.get('/bugs', { params });
      setBugs(res.data.bugs || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load bugs'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const t = setTimeout(() => loadBugs(), 180);
    return () => clearTimeout(t);
  }, [loadBugs]);

  const openReportModal = () => {
    setForm({
      title: '',
      description: '',
      stepsToReproduce: '',
      project: projects[0]?._id || '',
      severity: 'Medium',
      assignee: '',
    });
    setReportModalOpen(true);
  };

  const handleReportBug = async (e) => {
    e.preventDefault();
    if (!form.project) {
      showToast('Select a project to report a bug', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        stepsToReproduce: form.stepsToReproduce,
        project: form.project,
        severity: form.severity,
      };
      if (isAdmin && form.assignee) {
        payload.assignee = form.assignee;
      }
      await api.post('/bugs', payload);
      showToast('Bug report submitted');
      setReportModalOpen(false);
      await loadBugs();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to submit bug report'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateBug = async (bugId, patch) => {
    try {
      const res = await api.put(`/bugs/${bugId}`, patch);
      const updated = res.data.bug;
      setBugs((prev) => prev.map((b) => (b._id === bugId ? updated : b)));
      if (detailBug?._id === bugId) {
        setDetailBug(updated);
      }
      showToast('Bug updated');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update bug'), 'error');
    }
  };

  const handleDeleteBug = async (bug) => {
    try {
      await api.delete(`/bugs/${bug._id}`);
      showToast(`Deleted ${bug.issueKey}`);
      if (detailBug?._id === bug._id) setDetailBug(null);
      await loadBugs();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete bug'), 'error');
    }
  };

  return (
    <AppLayout
      breadcrumbs={['Bug Tracker']}
      headerAction={
        <button
          type="button"
          onClick={openReportModal}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Report Bug</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bug Tracker</h1>
          <p className="mt-1 text-sm text-slate-500">
            Log software defects, classify severity, assign developers, and track resolution.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search bugs by key, title, or symptoms..."
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by severity"
            value={filters.severity}
            onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="All">All Severities</option>
            {SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {BUG_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : bugs.length === 0 ? (
          <EmptyState
            icon={Bug}
            title="No bug reports found"
            description="No bugs match your current filters, or your engineering team has zero logged defects."
            action={
              projects.length > 0 ? (
                <button
                  type="button"
                  onClick={openReportModal}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  <span>Report First Bug</span>
                </button>
              ) : null
            }
          />
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Key</th>
                  <th className="py-3 px-4">Bug & Project</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assignee</th>
                  <th className="py-3 px-4">Reported</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {bugs.map((bug) => (
                  <tr key={bug._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {bug.issueKey}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <button
                        type="button"
                        onClick={() => setDetailBug(bug)}
                        className="font-medium text-slate-900 hover:text-indigo-600 text-left block truncate max-w-full"
                      >
                        {bug.title}
                      </button>
                      <p className="text-xs text-slate-500 truncate">
                        {bug.project?.name} · Reported by {bug.reporter?.name}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityText level={bug.severity} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        aria-label={`Change status for ${bug.issueKey}`}
                        value={bug.status}
                        onChange={(e) => handleUpdateBug(bug._id, { status: e.target.value })}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
                      >
                        {BUG_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {bug.assignee ? (
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={bug.assignee.name}
                            color={bug.assignee.avatarColor}
                            size="sm"
                          />
                          <span className="text-xs font-medium text-slate-700">
                            {bug.assignee.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDate(bug.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailBug(bug)}
                          title="Inspect bug & comments"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteBug(bug)}
                            title="Delete bug report"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Bug Modal */}
      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Report a Software Bug"
        subtitle="Provide clear reproduction steps to help engineers triage quickly."
      >
        <form onSubmit={handleReportBug} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Bug title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Token refresh fails silently after idle timeout"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Project</label>
              <select
                required
                value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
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
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Severity</label>
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isAdmin && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Assign developer <span className="text-slate-400 font-normal">(optional)</span>
              </label>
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
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe expected vs. actual behavior..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Steps to reproduce <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={form.stepsToReproduce}
              onChange={(e) => setForm({ ...form, stepsToReproduce: e.target.value })}
              placeholder="1. Navigate to...\n2. Click...\n3. Observe error..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Bug Report'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bug Details & Resolution Modal */}
      <Modal
        open={Boolean(detailBug)}
        onClose={() => setDetailBug(null)}
        title={detailBug ? `${detailBug.issueKey} — ${detailBug.title}` : ''}
        subtitle={detailBug?.project?.name}
        maxWidth="max-w-2xl"
      >
        {detailBug && (
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-200">
              <StatusText status={detailBug.status} />
              <span aria-hidden="true">·</span>
              <PriorityText level={detailBug.severity} />
              <span aria-hidden="true">·</span>
              <span>Reported by {detailBug.reporter?.name}</span>
              {detailBug.resolvedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 font-medium font-mono tabular-nums">
                    Resolved {formatDate(detailBug.resolvedAt)}
                  </span>
                </>
              )}
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">Issue Description</h3>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{detailBug.description}</p>
              </div>

              {detailBug.stepsToReproduce && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-1">Steps to Reproduce</h3>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap bg-slate-50 rounded-md border border-slate-200 p-3 font-mono text-xs">
                    {detailBug.stepsToReproduce}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Resolution Status
                  </label>
                  <select
                    value={detailBug.status}
                    onChange={(e) => handleUpdateBug(detailBug._id, { status: e.target.value })}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    {BUG_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {isAdmin && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Assigned Developer
                    </label>
                    <select
                      value={detailBug.assignee?._id || ''}
                      onChange={(e) =>
                        handleUpdateBug(detailBug._id, { assignee: e.target.value || null })
                      }
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                    >
                      <option value="">Unassigned</option>
                      {users.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            <CommentSection targetType="Bug" targetId={detailBug._id} />
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
