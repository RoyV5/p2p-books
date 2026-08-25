import { markNotificationRead } from '../api/notifications';

// Keyed by subject_type, not type - all five loan notification types
// share one destination, so this stays a one-line resolver per subject
// rather than growing a case per type. A future subject_type (e.g.
// 'friend_request') just adds another entry here.
const NOTIFICATION_ROUTES = {
  loan: (n) => ({
    screen: 'Loans',
    params: { initialTab: n.data?.role === 'owner' ? 'incoming' : 'outgoing' },
  }),
};

export function getNotificationDestination(notification) {
  return NOTIFICATION_ROUTES[notification.subjectType]?.(notification) ?? null;
}

// `data.counterpartName` is set server-side (see notify() in
// routes/loans.js) to whichever person the message is about, from the
// recipient's point of view - the requester, the accepter/decliner,
// the canceller, or whoever just confirmed a return.
const NOTIFICATION_MESSAGES = {
  loan_requested: (name) => `${name} requested to borrow a book from you`,
  loan_accepted: (name) => `${name} accepted your loan request`,
  loan_declined: (name) => `${name} declined your loan request`,
  loan_cancelled: (name) => `${name} cancelled their request`,
  loan_returned: (name) => `${name} confirmed a book return`,
};

const FALLBACK_MESSAGE = 'New notification';

export function getNotificationMessage(notification) {
  const buildMessage = NOTIFICATION_MESSAGES[notification.type];
  const name = notification.data?.counterpartName;

  if (!buildMessage || !name) {
    return FALLBACK_MESSAGE;
  }

  return buildMessage(name);
}

// Shared by the bell dropdown and NotificationsScreen: both mark
// whatever's currently on screen as read (see the "seen once rendered"
// policy - not "seen once tapped") without re-marking rows that are
// already read. `onRead` lets the caller optimistically flip its own
// local list before the requests settle.
export async function markRenderedAsRead(notifications, { token, onRead }) {
  const unread = notifications.filter((n) => !n.isRead);

  if (unread.length === 0) {
    return;
  }

  onRead?.(unread.map((n) => n.id));

  try {
    await Promise.all(
      unread.map((n) => markNotificationRead(n.id, token))
    );
  } catch (err) {
    console.error('Failed to mark notifications read:', err);
  }
}
