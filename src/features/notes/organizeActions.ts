import type { AddOutcome } from '@/features/add/upload';
import { supabase } from '@/lib/supabase';

export type OrganizeResult =
  | { status: 'ready'; title: string; sections: number; dropped?: number }
  | { status: 'not_enough_evidence' }
  | { status: 'failed'; reason: 'no_api_key' | 'unreadable' | 'ai_error' };

export async function organizeFile(fileId: string): Promise<OrganizeResult> {
  try {
    const { data, error } = await supabase.functions.invoke('organize', { body: { fileId } });
    if (error || !data?.status) return { status: 'failed', reason: 'ai_error' };
    return data as OrganizeResult;
  } catch {
    return { status: 'failed', reason: 'ai_error' };
  }
}

export async function deleteOrganized(fileId: string) {
  return supabase.from('note_versions').delete().eq('file_id', fileId);
}

export function shouldAutoOrganize(profile: { auto_organize?: boolean } | null, result: AddOutcome): boolean {
  return !!profile?.auto_organize && typeof result !== 'string' && result.status === 'filed' && result.folder === 'notes';
}

export function organizeMessage(r: OrganizeResult): string {
  if (r.status === 'ready') return '';
  if (r.status === 'not_enough_evidence') return 'Semly couldn’t back up enough of this note with your files to organize it.';
  if (r.reason === 'no_api_key') return 'Semly’s AI isn’t switched on yet, so notes can’t be organized.';
  if (r.reason === 'unreadable') return 'Semly couldn’t read enough of this note to organize it.';
  return 'Organizing didn’t finish. Try again in a minute.';
}
