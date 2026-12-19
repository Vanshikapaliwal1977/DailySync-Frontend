// An invite link opened while logged out is remembered here, so sign up /
// log in can continue straight to the join screen.
const KEY = 'dailysync_pending_invite';

export const pendingInvite = {
  get: () => localStorage.getItem(KEY) || '',
  set: (code) => code && localStorage.setItem(KEY, code),
  clear: () => localStorage.removeItem(KEY),
};

/** Where to go once someone is signed in. */
export const afterAuthPath = () => {
  const code = pendingInvite.get();
  return code ? `/join/${code}` : '/';
};
