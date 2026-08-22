import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
} from 'react-native';

import AvailabilityBadge from './AvailabilityBadge';

// Mirrors the search result card's book layout (title, authors,
// publisher/year, availability at the bottom) so a book reads the
// same way everywhere it shows up as a list item. Removing a book
// from the shelf lives in BookDetailModal now, not here.
export default function BookItem({ book, onPress }) {
  const subtitle = [book.publisher, book.publishedYear]
    .filter(Boolean)
    .join(' · ');

  return (
    <TouchableOpacity
      style={styles.listItem}
      onPress={() => onPress?.(book)}
      activeOpacity={0.7}
    >
      {book.coverUrl ? (
        <Image
          source={{ uri: book.coverUrl }}
          style={styles.cover}
        />
      ) : (
        <View style={styles.noCover}>
          <Text style={styles.noCoverText}>No cover</Text>
        </View>
      )}

      <View style={styles.bookInfo}>
        <Text style={styles.title} numberOfLines={2}>
          {book.title}
        </Text>

        <Text style={styles.authors} numberOfLines={1}>
          {book.authors?.join(', ') || 'Unknown author'}
        </Text>

        {subtitle !== '' && (
          <Text style={styles.subtitle}>{subtitle}</Text>
        )}

        <AvailabilityBadge
          book={book}
          requested={book.myRequestStatus === 'pending'}
        />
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
    width: 64,
    height: 92,
    borderRadius: 8,
    marginRight: 14,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },

  noCover: {
    width: 64,
    height: 92,
    borderRadius: 8,
    marginRight: 14,
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },

  noCoverText: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
  },

  bookInfo: {
    flex: 1,
    paddingTop: 2,
  },

  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 22,
  },

  authors: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 1,
  },

  subtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
});