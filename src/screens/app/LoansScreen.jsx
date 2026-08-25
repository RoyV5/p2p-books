import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View
} from 'react-native';

import { getLoans } from '../../api/loans';
import { useAuth } from '../../context/AuthContext';
import LoanListItem from '../../components/LoanListItem';
import LoanDetailModal from '../../components/LoanDetailModal';

const ROLE_FOR_TAB = { incoming: 'owner', outgoing: 'borrower' };

const EMPTY_TEXT = {
    incoming: 'No incoming requests.',
    outgoing: "You haven't requested any books."
};

export default function LoansScreen({ route }) {
    const { auth } = useAuth();
    const token = auth?.token;

    const [activeTab, setActiveTab] = useState(
        route.params?.initialTab ?? 'incoming'
    );
    const [loans, setLoans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedLoan, setSelectedLoan] = useState(null);

    // A notification tap navigates here with a fresh `initialTab` even
    // when this screen is already mounted (native-stack re-focuses the
    // existing instance rather than remounting it), so the tab has to
    // react to param changes explicitly rather than relying on the
    // useState initializer above running again.
    useEffect(() => {
        if (route.params?.initialTab) {
            setActiveTab(route.params.initialTab);
        }
    }, [route.params?.initialTab]);

    const loadLoans = useCallback(async () => {
        setError(null);
        setLoading(true);

        try {
            const data = await getLoans(ROLE_FOR_TAB[activeTab], token);
            setLoans(data);
        } catch (err) {
            setError(
                err.response?.data?.error || 'Could not load loans'
            );
        } finally {
            setLoading(false);
        }
    }, [activeTab, token]);

    useEffect(() => {
        loadLoans();
    }, [loadLoans]);

    // Home's "Recent activity" preview (and a loan notification) can
    // link straight to one loan. Guarded by the last loanId we already
    // opened, rather than a plain "opened once" flag, so tapping into
    // a *different* loan later still auto-opens it instead of being
    // silently ignored by a stale one-shot guard.
    const autoOpenedLoanId = useRef(null);

    useEffect(() => {
        const loanId = route.params?.loanId;

        if (!loanId || autoOpenedLoanId.current === loanId) {
            return;
        }

        const match = loans.find((loan) => loan.id === loanId);

        if (match) {
            autoOpenedLoanId.current = loanId;
            setSelectedLoan(match);
        }
    }, [route.params?.loanId, loans]);

    function handleChangeTab(tab) {
        if (tab === activeTab) {
            return;
        }
        setActiveTab(tab);
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>My Loans</Text>

            <View style={styles.typeToggleRow}>
                <Pressable
                    style={[
                        styles.typeToggleButton,
                        activeTab === 'incoming' && styles.typeToggleButtonActive
                    ]}
                    onPress={() => handleChangeTab('incoming')}
                >
                    <Text
                        style={[
                            styles.typeToggleText,
                            activeTab === 'incoming' && styles.typeToggleTextActive
                        ]}
                    >
                        Incoming
                    </Text>
                </Pressable>

                <Pressable
                    style={[
                        styles.typeToggleButton,
                        activeTab === 'outgoing' && styles.typeToggleButtonActive
                    ]}
                    onPress={() => handleChangeTab('outgoing')}
                >
                    <Text
                        style={[
                            styles.typeToggleText,
                            activeTab === 'outgoing' && styles.typeToggleTextActive
                        ]}
                    >
                        Outgoing
                    </Text>
                </Pressable>
            </View>

            {loading && (
                <ActivityIndicator size="large" style={styles.loading} />
            )}

            {error && <Text style={styles.error}>{error}</Text>}

            {!loading && !error && loans.length === 0 && (
                <Text style={styles.emptyText}>{EMPTY_TEXT[activeTab]}</Text>
            )}

            <FlatList
                data={loans}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <LoanListItem loan={item} onPress={setSelectedLoan} />
                )}
                contentContainerStyle={styles.listContent}
            />

            <LoanDetailModal
                loan={selectedLoan}
                visible={!!selectedLoan}
                onClose={() => setSelectedLoan(null)}
                onLoanChanged={loadLoans}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        backgroundColor: '#f5f5f5'
    },

    title: {
        fontSize: 30,
        fontWeight: '700',
        marginBottom: 20
    },

    typeToggleRow: {
        flexDirection: 'row',
        backgroundColor: '#eee',
        borderRadius: 8,
        padding: 4,
        marginBottom: 20
    },

    typeToggleButton: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 6,
        alignItems: 'center'
    },

    typeToggleButtonActive: {
        backgroundColor: '#fff'
    },

    typeToggleText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#888'
    },

    typeToggleTextActive: {
        color: '#222'
    },

    loading: {
        marginTop: 20
    },

    error: {
        color: 'red',
        marginBottom: 10
    },

    emptyText: {
        textAlign: 'center',
        color: '#888',
        marginTop: 20
    },

    listContent: {
        paddingBottom: 20
    }
});
