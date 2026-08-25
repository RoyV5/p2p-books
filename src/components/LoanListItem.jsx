import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
} from 'react-native';

export const LOAN_STATUS_META = {
  pending: { label: 'Pending', color: '#666', backgroundColor: '#eee' },
  // Reuses AVAILABILITY_META.borrowed's palette (src/api/availability.js).
  active: { label: 'Active', color: '#a17400', backgroundColor: '#fff8e1' },
  return_pending: {
    label: 'Awaiting return',
    color: '#1565c0',
    backgroundColor: '#e3f2fd',
  },
};

export const OVERDUE_META = {
  label: 'Overdue',
  color: '#c62828',
  backgroundColor: '#ffebee',
};

export default function LoanListItem({ loan, onPress }) {
  const meta = loan.overdue ? OVERDUE_META : LOAN_STATUS_META[loan.status];
  const counterpart = loan.role === 'owner' ? loan.borrower : loan.owner;

  return (
    <TouchableOpacity
      style={styles.listItem}
      onPress={() => onPress?.(loan)}
      activeOpacity={0.7}
    >
      {loan.book.coverUrl ? (
        <Image
          source={{ uri: loan.book.coverUrl }}
          style={styles.cover}
        />
      ) : (
        <View style={styles.noCover}>
          <Text style={styles.noCoverText}>No cover</Text>
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {loan.book.title}
        </Text>

        <Text style={styles.counterpart}>
          {loan.role === 'owner' ? 'Requested by' : 'Owned by'}{' '}
          {counterpart.displayName}
        </Text>

        {loan.dueDate && (
          <Text style={styles.dueDate}>Due {loan.dueDate}</Text>
        )}

        <View
          style={[styles.badge, { backgroundColor: meta.backgroundColor }]}
        >
          <Text style={[styles.badgeText, { color: meta.color }]}>
            {meta.label}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },

  cover: {
    width: 56,
    height: 80,
    borderRadius: 8,
    marginRight: 14,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },

  noCover: {
    width: 56,
    height: 80,
    borderRadius: 8,
    marginRight: 14,
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },

  noCoverText: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
  },

  info: {
    flex: 1,
    paddingTop: 2,
  },

  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 20,
  },

  counterpart: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },

  dueDate: {
    fontSize: 13,
    color: '#334155',
    marginTop: 4,
  },

  badge: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
    marginTop: 8,
  },

  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
