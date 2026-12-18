import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.js';
import api, { extractErrorMessage } from '../services/api.js';
import { formatDateTime } from '../utils/formatters.js';
import { Avatar } from './Avatar.jsx';

export function CommentSection({ targetType, targetId }) {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = useCallback(async () => {
    if (!targetId) return;
    setLoading(true);
    try {
      const res = await api.get('/comments', {
        params: { targetType, targetId },
      });
      setComments(res.data.comments || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load comments'), 'error');
    } finally {
      setLoading(false);
    }
  }, [targetType, targetId, showToast]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/comments', {
        targetType,
        targetId,
        text: text.trim(),
      });
      setComments((prev) => [...prev, res.data.comment]);
      setText('');
      showToast('Comment posted');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to post comment'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      showToast('Comment removed');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete comment'), 'error');
    }
  };

  return (
    <div className="border-t border-slate-200 pt-5 mt-5">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="h-4 w-4 text-slate-500" />
        <h3 className="text-sm font-semibold text-slate-900">
          Discussion <span className="text-slate-500 font-normal tabular-nums">({comments.length})</span>
        </h3>
      </div>

      {loading ? (
        <div className="space-y-3 py-2">
          <div className="h-12 rounded-md bg-slate-100 animate-pulse" />
          <div className="h-12 rounded-md bg-slate-100 animate-pulse" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-500 py-3">
          No comments yet. Share an update, blocker, or verification note below.
        </p>
      ) : (
        <div className="space-y-4 mb-5">
          {comments.map((comment) => {
            const canDelete =
              isAdmin || String(comment.author?._id) === String(user?._id);
            return (
              <div key={comment._id} className="flex gap-3">
                <Avatar
                  name={comment.author?.name || 'User'}
                  color={comment.author?.avatarColor}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
                      <span className="font-semibold text-slate-900 truncate">
                        {comment.author?.name || 'Unknown'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{comment.author?.role}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatDateTime(comment.createdAt)}</span>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(comment._id)}
                        title="Delete comment"
                        className="text-slate-400 hover:text-red-600 transition-colors p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap break-words">
                    {comment.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2 items-start">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          placeholder="Add a comment..."
          className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
        />
        <button
          type="submit"
          disabled={submitting || !text.trim()}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{submitting ? 'Posting...' : 'Post'}</span>
        </button>
      </form>
    </div>
  );
}
