import { useState } from 'react';
import {
    Alert,
    Image,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View
} from 'react-native';

import { cancelLoan, confirmReturn, declineLoan } from '../api/loans';
import { useAuth } from '../context/AuthContext';
import { LOAN_STATUS_META, OVERDUE_META } from './LoanListItem';
import LoanDecisionModal from './LoanDecisionModal';

export default function LoanDetailModal({
    loan,
    visible,
    onClose,
    onLoanChanged
}) {
    const { auth } = useAuth();
    const token = auth?.token;

    const [showDecision, setShowDecision] = useState(false);

    if (!loan) {
        return null;
    }

    const meta = loan.overdue ? OVERDUE_META : LOAN_STATUS_META[loan.status];
    const counterpart = loan.role === 'owner' ? loan.borrower : loan.owner;
    const myReturnedAt =
        loan.role === 'owner' ? loan.ownerReturnedAt : loan.borrowerReturnedAt;

    async function handleConfirmReturn() {
        try {
            await confirmReturn(loan.id, token);
            onLoanChanged();
            onClose();
        } catch (err) {
            Alert.alert(
                'Could not confirm return',
                err.response?.data?.error || 'Something went wrong'
            );
        }
    }

    function handleCancel() {
        Alert.alert(
            'Cancel this request?',
            `Cancel your request to borrow "${loan.book.title}"?`,
            [
                { text: 'Keep request', style: 'cancel' },
                { text: 'Cancel request', style: 'destructive', onPress: submitCancel }
            ]
        );
    }

    async function submitCancel() {
        try {
            await cancelLoan(loan.id, token);
            onLoanChanged();
            onClose();
        } catch (err) {
            Alert.alert(
                'Could not cancel request',
                err.response?.data?.error || 'Something went wrong'
            );
        }
    }

    function handleDecline() {
        Alert.alert(
            'Decline this request?',
            `Decline ${loan.borrower.displayName}'s request to borrow "${loan.book.title}"?`,
            [
                { text: 'Keep request', style: 'cancel' },
                { text: 'Decline', style: 'destructive', onPress: submitDecline }
            ]
        );
    }

    async function submitDecline() {
        try {
            await declineLoan(loan.id, token);
            onLoanChanged();
            onClose();
        } catch (err) {
            Alert.alert(
                'Could not decline request',
                err.response?.data?.error || 'Something went wrong'
            );
        }
    }

    function renderActions() {
        if (loan.status === 'pending') {
            if (loan.role === 'owner') {
                return (
                    <View style={styles.buttonRow}>
                        <Pressable
                            style={[styles.button, styles.declineButton]}
                            onPress={handleDecline}
                        >
                            <Text style={styles.declineButtonText}>Decline</Text>
                        </Pressable>

                        <Pressable
                            style={[styles.button, styles.acceptButton]}
                            onPress={() => setShowDecision(true)}
                        >
                            <Text style={styles.acceptButtonText}>Accept</Text>
                        </Pressable>
                    </View>
                );
            }

            return (
                <Pressable
                    style={[styles.button, styles.declineButton, styles.fullWidthButton]}
                    onPress={handleCancel}
                >
                    <Text style={styles.declineButtonText}>Cancel request</Text>
                </Pressable>
            );
        }

        // active or return_pending
        if (myReturnedAt) {
            return (
                <Text style={styles.waitingText}>
                    Waiting for {counterpart.displayName} to confirm
                </Text>
            );
        }

        return (
            <Pressable
                style={[styles.button, styles.acceptButton, styles.fullWidthButton]}
                onPress={handleConfirmReturn}
            >
                <Text style={styles.acceptButtonText}>Confirm Return</Text>
            </Pressable>
        );
    }

    return (
        <>
            {/*
              * Only one of these two Modals is ever visible at a time —
              * React Native (Android in particular) doesn't reliably
              * deliver touches to a second simultaneously-visible Modal,
              * which made the Accept/Decline buttons opened from here
              * look like they did nothing.
              */}
            <Modal
                visible={visible && !showDecision}
                transparent
                animationType="fade"
                onRequestClose={onClose}
            >
                <View style={styles.backdrop}>
                    <Pressable style={styles.backdropTap} onPress={onClose} />

                    <View style={styles.card}>
                        <Pressable
                            style={styles.closeButton}
                            onPress={onClose}
                            hitSlop={10}
                        >
                            <Text style={styles.closeButtonText}>✕</Text>
                        </Pressable>

                        <View style={styles.headerRow}>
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

                            <View style={styles.headerText}>
                                <Text style={styles.title}>{loan.book.title}</Text>

                                <Text style={styles.counterpart}>
                                    {loan.role === 'owner' ? 'Requested by' : 'Owned by'}{' '}
                                    {counterpart.displayName}
                                </Text>
                            </View>
                        </View>

                        <View
                            style={[styles.badge, { backgroundColor: meta.backgroundColor }]}
                        >
                            <Text style={[styles.badgeText, { color: meta.color }]}>
                                {meta.label}
                            </Text>
                        </View>

                        {loan.dueDate && (
                            <Text style={styles.dueDate}>Due {loan.dueDate}</Text>
                        )}

                        <View style={styles.actionSection}>{renderActions()}</View>
                    </View>
                </View>
            </Modal>

            <LoanDecisionModal
                loan={loan}
                visible={showDecision}
                onClose={() => {
                    setShowDecision(false);
                    onClose();
                }}
                onDecided={() => {
                    setShowDecision(false);
                    onLoanChanged();
                    onClose();
                }}
            />
        </>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20
    },

    backdropTap: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0
    },

    card: {
        width: '100%',
        maxWidth: 420,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20
    },

    closeButton: {
        position: 'absolute',
        top: 12,
        right: 12,
        zIndex: 1,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center'
    },

    closeButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333'
    },

    headerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingRight: 24
    },

    cover: {
        width: 72,
        height: 104,
        borderRadius: 6,
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#cbd5e1'
    },

    noCover: {
        width: 72,
        height: 104,
        borderRadius: 6,
        marginRight: 16,
        backgroundColor: '#eee',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        justifyContent: 'center',
        alignItems: 'center'
    },

    noCoverText: {
        color: '#999',
        fontSize: 12
    },

    headerText: {
        flex: 1,
        paddingTop: 2
    },

    title: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 6
    },

    counterpart: {
        fontSize: 14,
        color: '#666'
    },

    badge: {
        alignSelf: 'flex-start',
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 20,
        marginTop: 16
    },

    badgeText: {
        fontSize: 13,
        fontWeight: '600'
    },

    dueDate: {
        fontSize: 14,
        color: '#444',
        marginTop: 10
    },

    actionSection: {
        marginTop: 20
    },

    waitingText: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center'
    },

    buttonRow: {
        flexDirection: 'row',
        gap: 8
    },

    button: {
        flex: 1,
        borderRadius: 8,
        paddingVertical: 13,
        alignItems: 'center'
    },

    // `button`'s flex: 1 is meant to split width evenly inside
    // buttonRow (a flex row). Reused standalone in an auto-height
    // column, flex: 1 has no sibling to share space with and the
    // button collapses to zero height, clipping its own text —
    // override it back to a normal block width instead.
    fullWidthButton: {
        flex: 0,
        width: '100%'
    },

    declineButton: {
        backgroundColor: '#ffebee'
    },

    declineButtonText: {
        color: '#c62828',
        fontSize: 16,
        fontWeight: '600'
    },

    acceptButton: {
        backgroundColor: '#222'
    },

    acceptButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    }
});
