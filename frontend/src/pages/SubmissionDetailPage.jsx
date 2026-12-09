import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, ExternalLink, MessageSquarePlus, ShieldCheck } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/AlertBanner';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/Avatar';

export function SubmissionDetailPage() {
  const { submissionId } = useParams();
  const { user, isAdmin } = useAuth();

  const [submission, setSubmission] = useState(null);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [copied, setCopied] = useState(false);

  const [decision, setDecision] = useState('APPROVED');
  const [summary, setSummary] = useState('');
  const [initialComment, setInitialComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [commentInputs, setCommentInputs] = useState({});
  const [assignReviewerId, setAssignReviewerId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get(`/submissions/${submissionId}`);
      setSubmission(data);
      setAssignReviewerId(data.reviewerId ? String(data.reviewerId) : '');
      const { data: projData } = await apiClient.get(`/projects/${data.projectId}`);
      setProject(projData);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load submission'));
    } finally {
      setLoading(false);
    }
  }, [submissionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isLeader = isAdmin || project?.myProjectRole === 'LEADER';
  const isReviewerRole = isLeader || project?.myProjectRole === 'REVIEWER';
  const isAssignedOrOpen =
    !submission?.reviewerId || submission?.reviewerId === user?.id || isLeader;
  const isSelfSubmission = submission?.submittedById === user?.id;
  const canSubmitReview =
    project?.status === 'ACTIVE' &&
    isReviewerRole &&
    isAssignedOrOpen &&
    !(isSelfSubmission && !project?.allowSelfApproval);

  const handleCopyCode = async () => {
    if (!submission?.codeContent) return;
    try {
      await navigator.clipboard.writeText(submission.codeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleAssignReviewer = async (e) => {
    e.preventDefault();
    if (!assignReviewerId) return;
    setError('');
    setSuccess('');
    try {
      await apiClient.patch(`/submissions/${submissionId}/reviewer`, {
        reviewerId: Number(assignReviewerId),
      });
      setSuccess('Reviewer assigned.');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to assign reviewer'));
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmittingReview(true);
    try {
      await apiClient.post(`/submissions/${submissionId}/reviews`, {
        decision,
        summary,
        initialComment,
      });
      setSummary('');
      setInitialComment('');
      setSuccess(`Review recorded as ${decision.replace(/_/g, ' ')}.`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit review'));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAddComment = async (reviewId) => {
    const text = (commentInputs[reviewId] || '').trim();
    if (!text) return;
    setError('');
    try {
      await apiClient.post(`/reviews/${reviewId}/comments`, { commentText: text });
      setCommentInputs((prev) => ({ ...prev, [reviewId]: '' }));
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to post comment'));
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-stone-500">Loading review thread...</div>;
  }

  if (!submission) {
    return <AlertBanner type="error" message={error || 'Submission not found'} />;
  }

  const eligibleReviewers = (project?.members || []).filter(
    (m) => m.projectRole === 'REVIEWER' || m.projectRole === 'LEADER'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to={`/tasks/${submission.taskId}`}
            className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-[#E60023] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {submission.taskTitle}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-black text-stone-900">
              Review Pin · Submission v{submission.versionNumber}
            </h1>
            <StatusBadge value={submission.status} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <Avatar name={submission.submittedByName} size="sm" />
            <span>
              <strong className="text-stone-900">{submission.submittedByName}</strong> in{' '}
              <Link to={`/projects/${submission.projectId}`} className="font-bold text-[#E60023] hover:underline">
                #{submission.projectName.toLowerCase().replace(/\s+/g, '-')}
              </Link>{' '}
              · {new Date(submission.createdAt).toLocaleString()}
            </span>
          </div>
        </div>

        {submission.status === 'CHANGES_REQUESTED' &&
          (submission.submittedById === user?.id || isLeader) &&
          project?.status === 'ACTIVE' && (
            <Link
              to={`/tasks/${submission.taskId}/submit`}
              className="rounded-full bg-[#E60023] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#AD081B]"
            >
              Submit Updated Version
            </Link>
          )}
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Submitted Artifact */}
          <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-stone-900">
                {submission.submissionType === 'GITHUB_URL' ? 'GitHub Pull Request' : 'Code Snippet (Safe Read-Only)'}
              </h2>
              <span className="rounded-full bg-[#FAF9F7] px-3 py-1 text-xs font-semibold text-stone-600">
                Reviewer: <strong>{submission.reviewerName || 'Unassigned'}</strong>
              </span>
            </div>

            {submission.description && (
              <p className="rounded-2xl bg-[#FAF9F7] p-4 text-sm text-stone-700">{submission.description}</p>
            )}

            {submission.submissionType === 'GITHUB_URL' ? (
              <div className="space-y-2">
                {submission.pullRequestUrl && (
                  <a
                    href={submission.pullRequestUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#111827] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#E60023]"
                  >
                    {submission.pullRequestUrl}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                {submission.repositoryUrl && (
                  <p className="text-xs text-stone-500">
                    Repository:{' '}
                    <a
                      href={submission.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#1D4ED8] hover:underline"
                    >
                      {submission.repositoryUrl}
                    </a>
                  </p>
                )}
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-stone-800 bg-[#111827]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs text-stone-300">
                  <span className="font-mono">snippet-v{submission.versionNumber}.txt</span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/20"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="max-h-[480px] overflow-auto p-4 font-mono text-xs leading-relaxed text-stone-100">
                  <code>{submission.codeContent}</code>
                </pre>
              </div>
            )}
          </section>

          {/* Threaded Reviews & Comments */}
          <section className="space-y-4">
            <h2 className="text-base font-extrabold text-stone-900">
              Review Discussion Threads ({submission.reviews.length})
            </h2>
            {submission.reviews.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 bg-white py-8 text-center text-sm text-stone-500">
                No reviews have been submitted for this version yet.
              </div>
            ) : (
              submission.reviews.map((r) => (
                <div key={r.id} className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={r.reviewerName} size="md" />
                      <div>
                        <p className="text-sm font-extrabold text-stone-900">{r.reviewerName}</p>
                        <p className="text-xs text-stone-400">{new Date(r.reviewedAt).toLocaleString()}</p>
                      </div>
                    </div>
                    <StatusBadge value={r.decision} />
                  </div>
                  {r.summary && <p className="text-sm text-stone-700">{r.summary}</p>}

                  <div className="space-y-2.5 border-l-2 border-stone-200 pl-4">
                    {r.comments.map((c) => (
                      <div key={c.id} className="flex items-start gap-2.5 rounded-2xl bg-[#FAF9F7] p-3.5 text-sm">
                        <Avatar name={c.authorName} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap justify-between gap-2 text-xs text-stone-500">
                            <span className="font-bold text-stone-900">{c.authorName}</span>
                            <span>{new Date(c.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-stone-800">{c.commentText}</p>
                        </div>
                      </div>
                    ))}

                    {project?.status === 'ACTIVE' && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={commentInputs[r.id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddComment(r.id);
                            }
                          }}
                          placeholder="Reply in thread..."
                          className="flex-1 rounded-full border border-stone-300 bg-[#FAF9F7] px-4 py-2 text-sm focus:border-[#E60023] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddComment(r.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#111827] px-4 py-2 text-xs font-bold text-white hover:bg-[#E60023]"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" /> Reply
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Review Action Sidebar */}
        <aside className="h-fit space-y-4">
          {isLeader && project?.status === 'ACTIVE' && (
            <form
              onSubmit={handleAssignReviewer}
              className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-extrabold text-stone-900">Assign Reviewer</h3>
              <select
                value={assignReviewerId}
                onChange={(e) => setAssignReviewerId(e.target.value)}
                className="w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm"
              >
                <option value="">Select reviewer...</option>
                {eligibleReviewers.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name} ({m.projectRole})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full rounded-full bg-[#EFECE8] px-3 py-2 text-xs font-bold text-stone-800 hover:bg-stone-200"
              >
                Update Reviewer
              </button>
            </form>
          )}

          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 flex items-center gap-1.5 text-base font-extrabold text-stone-900">
              <ShieldCheck className="h-4 w-4 text-[#E60023]" />
              Submit Review Decision
            </h3>
            {isSelfSubmission && !project?.allowSelfApproval ? (
              <p className="rounded-2xl bg-[#FAF9F7] p-3.5 text-xs text-stone-600">
                Self-approval is disabled for this project. Another authorized reviewer or leader must review your submission.
              </p>
            ) : !canSubmitReview ? (
              <p className="rounded-2xl bg-[#FAF9F7] p-3.5 text-xs text-stone-600">
                You do not have reviewer permissions for this submission.
              </p>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <div>
                  <label htmlFor="rev-decision" className="block text-xs font-bold uppercase text-stone-600">
                    Decision
                  </label>
                  <select
                    id="rev-decision"
                    value={decision}
                    onChange={(e) => setDecision(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm"
                  >
                    <option value="APPROVED">APPROVED</option>
                    <option value="CHANGES_REQUESTED">CHANGES_REQUESTED</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rev-summary" className="block text-xs font-bold uppercase text-stone-600">
                    Review Summary
                  </label>
                  <textarea
                    id="rev-summary"
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Overall assessment..."
                    className="mt-1 w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="rev-comment" className="block text-xs font-bold uppercase text-stone-600">
                    Initial Comment (optional)
                  </label>
                  <textarea
                    id="rev-comment"
                    rows={2}
                    value={initialComment}
                    onChange={(e) => setInitialComment(e.target.value)}
                    placeholder="Specific feedback..."
                    className="mt-1 w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full rounded-full bg-[#E60023] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#AD081B] disabled:opacity-60"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
