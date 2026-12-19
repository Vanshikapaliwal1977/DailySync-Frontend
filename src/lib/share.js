import { formatInviteCode, inviteLink } from './people';

/** Native share sheet where available, clipboard otherwise. */
export async function shareInvite(workspace, toast) {
  const url = inviteLink(workspace.inviteCode);
  const text = `Join ${workspace.name} on DailySync — code ${formatInviteCode(workspace.inviteCode)}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: `Join ${workspace.name}`, text, url });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast?.show('Invite link copied');
  } catch {
    toast?.show({ tone: 'error', message: 'Could not copy the link' });
  }
}
