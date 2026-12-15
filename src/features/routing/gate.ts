export type GateInput = { hasDraft: boolean; draftDone: boolean; signedIn: boolean; onboarded: boolean; path: string };

const OPEN = ['/onboarding', '/sign-in', '/upgrade'];
const startsWith = (path: string, roots: string[]) => roots.some((r) => path === r || path.startsWith(r + '/'));

/** Where a visitor should be sent, or null to stay put. */
export function decideRoute({ hasDraft, draftDone, signedIn, onboarded, path }: GateInput): string | null {
  if (signedIn) {
    if (onboarded) return startsWith(path, ['/onboarding', '/sign-in']) ? '/' : null;
    if (hasDraft) return null; // the layout saves the draft, then the profile is onboarded
    return startsWith(path, ['/onboarding']) ? null : '/onboarding';
  }
  if (startsWith(path, OPEN)) return null;
  return hasDraft && draftDone ? '/sign-in' : '/onboarding';
}
