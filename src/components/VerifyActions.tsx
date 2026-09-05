'use client';

import { useTransition } from 'react';
import { approveTrainer, approveGym, rejectApplication } from '@/lib/actions';
import { useToast } from '@/components/ToastProvider';

export default function VerifyActions({ userId, role }: { userId: string; role: 'trainer' | 'gym' }) {
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function approve() {
    startTransition(async () => {
      const res = role === 'trainer' ? await approveTrainer(userId) : await approveGym(userId);
      toast(res.error ? res.error : 'Approved');
    });
  }

  function reject() {
    if (!confirm('Reject this application?')) return;
    startTransition(async () => {
      const res = await rejectApplication(userId, role);
      toast(res.error ? res.error : 'Application rejected');
    });
  }

  return (
    <div className="verify-actions">
      <button className="btn btn-neon btn-sm" onClick={approve} disabled={isPending}>Approve</button>
      <button className="btn btn-outline btn-sm" onClick={reject} disabled={isPending}>Reject</button>
    </div>
  );
}
