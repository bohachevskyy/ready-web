// WebKit wipes or closes IndexedDB when an in-app browser (WKWebView) tears the
// page down or the OS clears site data. The app itself never uses IndexedDB, so
// these errors only come from Firebase internals (Installations/Analytics/Auth),
// usually as unhandled rejections we cannot catch, and need no action from us.
const INDEXED_DB_TEARDOWN_MESSAGES = [
  'Database deleted by request of the user',
  'The database connection is closing',
  'Connection to Indexed Database server lost',
];

const getMessage = (value: unknown): string => {
  if (typeof value === 'string') {
    return value;
  }
  if (value && typeof value === 'object' && 'message' in value) {
    const message = (value as { message?: unknown }).message;
    return typeof message === 'string' ? message : '';
  }
  return '';
};

export const isIndexedDBTeardownError = (
  error: unknown,
  eventMessages: string[] = []
): boolean => {
  const messages = [getMessage(error), ...eventMessages];
  return messages.some((message) =>
    INDEXED_DB_TEARDOWN_MESSAGES.some((pattern) => message.includes(pattern))
  );
};
