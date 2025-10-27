export interface Suggestion {
  id: number;
  tweetId: string;
  tweetContent: string;
  tweetAuthor: string;
  tweetUrl: string;
  suggestedReply: string;
  originalReply?: string;
  editedReply?: string;
  rejectionReason?: string;
  status: 'pending' | 'approved' | 'rejected' | 'posted';
  createdAt: string;
  updatedAt: string;
}

export interface Stats {
  pending: number;
  approved: number;
  rejected: number;
  posted: number;
}
