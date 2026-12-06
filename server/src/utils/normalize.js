const STATUS_MAP = {
  pending: 'Pending',
  todo: 'Pending',
  'to do': 'Pending',
  processing: 'Processing',
  'in progress': 'Processing',
  in_progress: 'Processing',
  inprogress: 'Processing',
  done: 'Done',
  completed: 'Done',
  complete: 'Done',
};

const PRIORITY_MAP = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

const ROLE_MAP = {
  admin: 'Admin',
  member: 'Member',
};

function normalizeStatus(value) {
  if (typeof value !== 'string') return null;
  return STATUS_MAP[value.trim().toLowerCase()] || null;
}

function normalizePriority(value) {
  if (typeof value !== 'string') return null;
  return PRIORITY_MAP[value.trim().toLowerCase()] || null;
}

function normalizeRole(value) {
  if (typeof value !== 'string') return null;
  return ROLE_MAP[value.trim().toLowerCase()] || null;
}

/**
 * Strips dangerous HTML tags/attributes from rich text descriptions
 * while preserving safe formatting tags.
 */
function sanitizeRichText(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<\/?(iframe|object|embed|form|input|button|meta|link)[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*'|javascript:[^\s>]*)/gi, '$1="#"')
    .trim();
}

module.exports = {
  normalizeStatus,
  normalizePriority,
  normalizeRole,
  sanitizeRichText,
};
