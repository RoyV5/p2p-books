import { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';

import { acceptLoan } from '../api/loans';
import { useAuth } from '../context/AuthContext';

const MIN_LOAN_DAYS = 7;
const MAX_LOAN_DAYS = 90;
const DEFAULT_LOAN_DAYS = 30;

function computeDueDate(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export default function LoanDecisionModal({
    loan,
    visible,
    onClose,
    onDecided
}) {
    const { auth } = useAuth();
    const token = auth?.token;

    const [daysText, setDaysText] = useState(String(DEFAULT_LOAN_DAYS));

    useEffect(() => {
        setDaysText(String(DEFAULT_LOAN_DAYS));
    }, [loan?.id]);

    if (!loan) {
        return null;
    }

    const days = parseInt(daysText, 10);
    const isValidDays =
        Number.isInteger(days) && days >= MIN_LOAN_DAYS && days <= MAX_LOAN_DAYS;

    function step(delta) {
        const current = Number.isInteger(days) ? days : DEFAULT_LOAN_DAYS;
        const next = Math.min(MAX_LOAN_DAYS, Math.max(MIN_LOAN_DAYS, current + delta));
        setDaysText(String(next));
    }

    async function handleAccept() {
        try {
            await acceptLoan(loan.id, computeDueDate(days), token);
            onDecided();
        } catch (err) {
            Alert.alert(
                'Could not accept request',
                err.response?.data?.error || 'Something went wrong'
            );
        }
    }

    return (
        <Modal
            visible={visible}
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

                    <Text style={styles.title}>
                        Accept {loan.borrower.displayName}&apos;s request
                    </Text>

                    <Text style={styles.subtitle}>{loan.book.title}</Text>

                    <Text style={styles.dueDateLabel}>Loan length (days)</Text>

                    <View style={styles.dueDateRow}>
                        <Pressable
                            style={styles.stepButton}
                            onPress={() => step(-1)}
                            hitSlop={8}
                        >
                            <Text style={styles.stepButtonText}>−</Text>
                        </Pressable>

                        <TextInput
                            value={daysText}
                            onChangeText={setDaysText}
                            keyboardType="number-pad"
                            style={styles.dueDateInput}
                            maxLength={2}
                        />

                        <Pressable
                            style={styles.stepButton}
                            onPress={() => step(1)}
                            hitSlop={8}
                        >
                            <Text style={styles.stepButtonText}>+</Text>
                        </Pressable>
                    </View>

                    {!isValidDays && (
                        <Text style={styles.error}>
                            Enter a number between {MIN_LOAN_DAYS} and {MAX_LOAN_DAYS}
                        </Text>
                    )}

                    <View style={styles.buttonRow}>
                        <Pressable
                            style={[styles.button, styles.cancelButton]}
                            onPress={onClose}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </Pressable>

                        <Pressable
                            style={[
                                styles.button,
                                styles.acceptButton,
                                !isValidDays && styles.acceptButtonDisabled
                            ]}
                            onPress={handleAccept}
                            disabled={!isValidDays}
                        >
                            <Text
                                style={[
                                    styles.acceptButtonText,
                                    !isValidDays && styles.acceptButtonTextDisabled
                                ]}
                            >
                                Accept
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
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

    title: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 4,
        paddingRight: 24
    },

    subtitle: {
        fontSize: 14,
        color: '#666',
        marginBottom: 20
    },

    dueDateLabel: {
        fontSize: 13,
        color: '#888',
        marginBottom: 8
    },

    dueDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center'
    },

    stepButton: {
        width: 40,
        height: 40,
        borderRadius: 8,
        backgroundColor: '#eee',
        justifyContent: 'center',
        alignItems: 'center'
    },

    stepButtonText: {
        fontSize: 20,
        fontWeight: '600',
        color: '#333'
    },

    dueDateInput: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        paddingVertical: 10,
        marginHorizontal: 12,
        width: 70,
        fontSize: 18,
        fontWeight: '600',
        textAlign: 'center'
    },

    error: {
        fontSize: 12,
        color: '#c62828',
        textAlign: 'center',
        marginTop: 10
    },

    buttonRow: {
        flexDirection: 'row',
        marginTop: 24
    },

    button: {
        flex: 1,
        borderRadius: 8,
        paddingVertical: 13,
        alignItems: 'center'
    },

    cancelButton: {
        backgroundColor: '#ffebee',
        marginRight: 8
    },

    cancelButtonText: {
        color: '#c62828',
        fontSize: 16,
        fontWeight: '600'
    },

    acceptButton: {
        backgroundColor: '#222',
        marginLeft: 8
    },

    acceptButtonDisabled: {
        backgroundColor: '#eee'
    },

    acceptButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    },

    acceptButtonTextDisabled: {
        color: '#999'
    }
});
