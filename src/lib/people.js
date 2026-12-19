// Teammates have no photos in the API, so avatars are initials on a
// colour picked deterministically from the design's palette.
const AVATAR_COLORS = [
  '#4C74B0', // progress blue
  '#C8822E', // warm amber
  '#7A5BA6', // plum
  '#4F8A62', // done green
  '#C4506A', // rose
  '#2C8582', // teal
  '#B07E22', // ochre
  '#5B6876', // slate
];

const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

export const avatarColor = (seed = '') => AVATAR_COLORS[hash(String(seed)) % AVATAR_COLORS.length];

export const initials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const firstName = (name = '') => String(name).trim().split(/\s+/)[0] || '';

export const idOf = (v) => (v && typeof v === 'object' ? v._id : v);

export const sameId = (a, b) => Boolean(a && b) && String(idOf(a)) === String(idOf(b));

// Workspace colours offered on Create workspace (05).
export const WORKSPACE_COLORS = ['#5A8F76', '#4C74B0', '#C8582E', '#D4892C', '#7A5BA6'];

export const workspaceInitial = (name = '') => (String(name).trim()[0] || 'W').toUpperCase();

/** "PIN482" -> "PIN-482"; legacy hex codes are shown as-is. */
export const formatInviteCode = (code = '') => {
  const c = String(code);
  return /^[A-Z]{3}[0-9]{3}$/.test(c) ? `${c.slice(0, 3)}-${c.slice(3)}` : c;
};

export const inviteLink = (code) => `${window.location.origin}/join/${formatInviteCode(code).toLowerCase()}`;

/* Invite codes — same rules as the backend (utils/inviteCode.js). */
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const CODE_PATTERN = /^[A-Z]{3}[0-9]{3}$/;
const randomLetter = () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];

export const codePrefix = (name = '', fallback = '') => {
  const words = String(name)
    .toUpperCase()
    .replace(/[^A-Z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const pool = [];
  words.forEach((w) => pool.push(w[0]));
  words.forEach((w) => pool.push(...w.slice(1)));
  const prefix = pool.filter((ch) => CODE_LETTERS.includes(ch)).slice(0, 3);
  const pad = (fallback || '').split('');
  while (prefix.length < 3) prefix.push(pad[prefix.length] || randomLetter());
  return prefix.join('');
};

export const randomDigits = () => String(Math.floor(Math.random() * 1000)).padStart(3, '0');

export const normalizeInviteCode = (value) =>
  String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
