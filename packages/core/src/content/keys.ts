/** Settings the content manager keeps in `storage.kv`. Everybody else leaves them alone, except to erase them. */
export const CONTENT_KEYS = {
  register: 'content.register',
  job: 'content.job',
  trial: 'content.trial',
  setbacks: 'content.setbacks',
  lastCheckedAt: 'content.lastCheckedAt',
} as const;
