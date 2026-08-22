export const AVAILABILITY = {
    AVAILABLE: 'available',
    BORROWED: 'borrowed',
    UNAVAILABLE: 'unavailable'
};

export const AVAILABILITY_META = {
    [AVAILABILITY.AVAILABLE]: {
        label: 'Available',
        color: '#2e7d32',
        backgroundColor: '#e8f5e9'
    },
    [AVAILABILITY.BORROWED]: {
        label: 'Lent out',
        color: '#a17400',
        backgroundColor: '#fff8e1'
    },
    [AVAILABILITY.UNAVAILABLE]: {
        label: 'Not for loaning',
        color: '#c62828',
        backgroundColor: '#ffebee'
    }
};

export function getBookAvailability(book) {
    return book.availability || AVAILABILITY.AVAILABLE;
}