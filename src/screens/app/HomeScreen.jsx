import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { getMyShelf } from '../../api/shelf';
import { getDiscoverUsers } from '../../api/search';
import { getLoans } from '../../api/loans';
import NotificationBell from '../../components/NotificationBell';
import HomeSectionCard from '../../components/HomeSectionCard';
import BookCoverThumb from '../../components/BookCoverThumb';
import DiscoverUserTile from '../../components/DiscoverUserTile';
import LoanListItem from '../../components/LoanListItem';

const RECENT_BOOKS_LIMIT = 4;
const RECENT_LOANS_LIMIT = 3;

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function SectionHeading({ title, subtitle }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const { auth } = useAuth();
  const user = auth?.user;
  const token = auth?.token;
  const insets = useSafeAreaInsets();

  const [recentBooks, setRecentBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);

  const [discoverUsers, setDiscoverUsers] = useState([]);
  const [discoverLoading, setDiscoverLoading] = useState(true);

  const [recentLoans, setRecentLoans] = useState([]);
  const [loansLoading, setLoansLoading] = useState(true);

  const loadBooks = useCallback(async () => {
    if (!token) return;

    try {
      const shelf = await getMyShelf(token);
      setRecentBooks(shelf.slice(0, RECENT_BOOKS_LIMIT));
    } catch (err) {
      console.error('Failed to load shelf preview:', err);
    } finally {
      setBooksLoading(false);
    }
  }, [token]);

  const loadDiscover = useCallback(async () => {
    if (!token) return;

    try {
      const recommendations = await getDiscoverUsers(token);
      setDiscoverUsers(recommendations);
    } catch (err) {
      console.error('Failed to load discover recommendations:', err);
    } finally {
      setDiscoverLoading(false);
    }
  }, [token]);

  const loadActivity = useCallback(async () => {
    if (!token) return;

    try {
      const loans = await getLoans(undefined, token);
      setRecentLoans(loans.slice(0, RECENT_LOANS_LIMIT));
    } catch (err) {
      console.error('Failed to load recent activity:', err);
    } finally {
      setLoansLoading(false);
    }
  }, [token]);

  // The three widgets still fetch concurrently (Promise.all fires them
  // all at once, not one after another), but the very first time this
  // screen appears - right after login/register/hydration - nothing
  // is shown until all three have settled, so the dashboard appears
  // fully populated instead of sections popping in one at a time as
  // each request happens to finish. Later focuses (navigating back
  // here) skip this gate and refresh quietly in the background.
  const [initialLoading, setInitialLoading] = useState(true);
  const hasLoadedOnce = useRef(false);

  useFocusEffect(
    useCallback(() => {
      async function loadAll() {
        await Promise.all([loadBooks(), loadDiscover(), loadActivity()]);

        if (!hasLoadedOnce.current) {
          hasLoadedOnce.current = true;
          setInitialLoading(false);
        }
      }

      loadAll();
    }, [loadBooks, loadDiscover, loadActivity])
  );

  function openLoan(loan) {
    navigation.navigate('Loans', {
      initialTab: loan.role === 'owner' ? 'incoming' : 'outgoing',
      loanId: loan.id,
    });
  }

  function openProfile(userId) {
    navigation.navigate('UserProfile', { userId });
  }

  const firstName = user?.displayName?.split(' ')[0] || 'Reader';

  if (initialLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0f172a" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.greetingTextContainer}>
            <Text style={styles.greetingName}>
              {getGreeting()}, {firstName}
            </Text>
            <Text style={styles.greetingSub}>What are you reading?</Text>
          </View>

          <View style={styles.headerActions}>
            <NotificationBell />

            {/* Avatar doubles as the settings entry point - standard
                practice to tuck account settings behind the profile
                picture rather than a separate icon. */}
            <Pressable
              onPress={() => navigation.navigate('Settings')}
              hitSlop={8}
            >
              {user?.profilePictureUrl ? (
                <Image source={{ uri: user.profilePictureUrl }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.placeholderText}>
                    {user?.displayName?.charAt(0)?.toUpperCase() || '?'}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {(discoverLoading || discoverUsers.length > 0) && (
          <>
            <SectionHeading
              title="Discover"
              subtitle="See what other readers have"
            />

            <HomeSectionCard
              footerLabel="Find more"
              onFooterPress={() =>
                navigation.navigate('Search', { initialType: 'users' })
              }
            >
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {discoverUsers.map(({ user: discoverUser }) => (
                  <DiscoverUserTile
                    key={discoverUser.id}
                    user={discoverUser}
                    onPress={() => openProfile(discoverUser.id)}
                  />
                ))}
              </ScrollView>
            </HomeSectionCard>
          </>
        )}

        <SectionHeading
          title="My Books"
          subtitle="Your recently added books"
        />

        <HomeSectionCard
          footerLabel="View all"
          onFooterPress={() => navigation.navigate('Shelf')}
        >
          {booksLoading ? null : recentBooks.length === 0 ? (
            <Pressable
              onPress={() => navigation.navigate('Shelf', { autoScan: true })}
            >
              <Text style={styles.emptyLink}>
                No books yet - tap to add your first
              </Text>
            </Pressable>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {recentBooks.map((book) => (
                <BookCoverThumb
                  key={book.isbn}
                  book={book}
                  onPress={() =>
                    navigation.navigate('Shelf', { openIsbn: book.isbn })
                  }
                />
              ))}
            </ScrollView>
          )}
        </HomeSectionCard>

        <SectionHeading
          title="Recent activity"
          subtitle="Your latest loan activity"
        />

        <HomeSectionCard
          footerLabel="View all"
          onFooterPress={() => navigation.navigate('Loans')}
        >
          {loansLoading ? null : recentLoans.length === 0 ? (
            <Text style={styles.emptyText}>No loan activity yet.</Text>
          ) : (
            recentLoans.map((loan) => (
              <LoanListItem key={loan.id} loan={loan} onPress={openLoan} />
            ))
          )}
        </HomeSectionCard>
      </ScrollView>

      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={() => navigation.navigate('Shelf', { autoScan: true })}
      >
        <MaterialIcons name="qr-code-scanner" size={20} color="#fff" />
        <Text style={styles.fabText}>Scan</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },

  greetingTextContainer: {
    flex: 1,
    paddingRight: 16,
  },

  greetingName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 30,
  },

  greetingSub: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: '500',
    marginTop: 4,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },

  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },

  placeholderText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#475569',
  },

  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },

  sectionHeading: {
    marginBottom: 8,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
  },

  sectionSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 1,
  },

  emptyText: {
    color: '#94a3b8',
    fontSize: 13,
  },

  emptyLink: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '600',
  },

  fab: {
    position: 'absolute',
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0f172a',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },

  fabText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
