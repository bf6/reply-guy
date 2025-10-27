import React, { useState } from 'react';
import { Suggestion } from '../types';

interface Props {
  suggestion: Suggestion;
  onAction: () => void;
}

function SuggestionCard({ suggestion, onAction }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(suggestion.suggestedReply);
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  const handleApprove = async () => {
    try {
      await fetch(`/api/suggestions/${suggestion.id}/approve`, {
        method: 'POST',
      });
      onAction();
    } catch (error) {
      console.error('Error approving:', error);
      alert('Failed to approve suggestion');
    }
  };

  const handleEdit = async () => {
    if (!editedText.trim()) {
      alert('Reply cannot be empty');
      return;
    }

    try {
      await fetch(`/api/suggestions/${suggestion.id}/edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ editedReply: editedText }),
      });
      setIsEditing(false);
      onAction();
    } catch (error) {
      console.error('Error editing:', error);
      alert('Failed to edit suggestion');
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    try {
      await fetch(`/api/suggestions/${suggestion.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectionReason }),
      });
      setIsRejecting(false);
      onAction();
    } catch (error) {
      console.error('Error rejecting:', error);
      alert('Failed to reject suggestion');
    }
  };

  const handlePost = async () => {
    if (!confirm('Post this reply to X?')) return;

    setIsPosting(true);
    try {
      const response = await fetch(`/api/suggestions/${suggestion.id}/post`, {
        method: 'POST',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to post');
      }

      alert('Posted successfully!');
      onAction();
    } catch (error) {
      console.error('Error posting:', error);
      alert(`Failed to post to X: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsPosting(false);
    }
  };

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    posted: 'bg-blue-100 text-blue-800',
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
      {/* Header with status badge */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[suggestion.status]}`}>
              {suggestion.status.toUpperCase()}
            </span>
            <span className="text-sm text-gray-500">
              ID: {suggestion.id}
            </span>
          </div>
        </div>
        <div className="text-sm text-gray-500">
          {new Date(suggestion.createdAt).toLocaleString()}
        </div>
      </div>

      {/* Original Tweet */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
            <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" />
          </svg>
          <span className="font-semibold text-gray-700">{suggestion.tweetAuthor}</span>
        </div>
        <p className="text-gray-800 mb-2">{suggestion.tweetContent}</p>
        <a
          href={suggestion.tweetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline text-sm"
        >
          View on X →
        </a>
      </div>

      {/* Suggested Reply */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="font-semibold text-gray-700">Suggested Reply:</span>
          <span className="text-sm text-gray-500">({suggestion.suggestedReply.length}/280 chars)</span>
        </div>

        {isEditing ? (
          <div>
            <textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={4}
              maxLength={280}
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleEdit}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Save & Approve
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditedText(suggestion.suggestedReply);
                }}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <p className="text-gray-800">{suggestion.suggestedReply}</p>
            {suggestion.editedReply && (
              <div className="mt-2 pt-2 border-t border-green-300">
                <span className="text-sm text-green-700">✏️ Edited from: </span>
                <span className="text-sm text-gray-600 italic">{suggestion.originalReply}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rejection Reason (if rejected) */}
      {suggestion.rejectionReason && (
        <div className="mb-4 p-3 bg-red-50 rounded-lg border border-red-200">
          <span className="text-sm font-semibold text-red-700">Rejection Reason: </span>
          <span className="text-sm text-gray-700">{suggestion.rejectionReason}</span>
        </div>
      )}

      {/* Rejection Input */}
      {isRejecting && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Why are you rejecting this suggestion?
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            rows={3}
            placeholder="e.g., Too generic, doesn't match my tone, factually incorrect..."
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleReject}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Confirm Rejection
            </button>
            <button
              onClick={() => {
                setIsRejecting(false);
                setRejectionReason('');
              }}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {suggestion.status === 'pending' && !isEditing && !isRejecting && (
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleApprove}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            ✅ Approve
          </button>
          <button
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            ✏️ Edit
          </button>
          <button
            onClick={() => setIsRejecting(true)}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
          >
            ❌ Reject
          </button>
        </div>
      )}

      {suggestion.status === 'approved' && (
        <div className="flex gap-2">
          <button
            onClick={handlePost}
            disabled={isPosting}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50"
          >
            {isPosting ? '⏳ Posting...' : '📮 Post to X'}
          </button>
          <button
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
          >
            ✏️ Edit Again
          </button>
        </div>
      )}
    </div>
  );
}

export default SuggestionCard;
