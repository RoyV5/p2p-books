import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMe } from '../api/auth'
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [auth, setAuth] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionError, setSessionError] = useState(null);

    useEffect(() => {
        async function hydrateSession() {
            try {
                const token = await AsyncStorage.getItem('authToken');

                if (!token) {
                    return;
                }

                const user = await getMe(token);

                setAuth({
                    token,
                    user
                });
            } catch (err) {
                if (err.response?.status === 401) {
                    await AsyncStorage.removeItem('authToken');
                    setAuth(null);
                } else {
                    console.error(
                        'Failed to restore session:',
                        err
                    );
                    setSessionError(
                        'We couldn\'t reach the server to restore your session.'
                    );
                }
            } finally {
                setLoading(false);
            }
        }

        hydrateSession();
    }, []);

    async function login(authResult) {
        setSessionError(null);
        setAuth(authResult);

        await AsyncStorage.setItem(
            'authToken',
            authResult.token
        );
    }

    async function logout() {
        setSessionError(null);
        setAuth(null);

        await AsyncStorage.removeItem('authToken');
    }

    function updateUser(updatedFields) {
    setAuth(previous => ({
        ...previous,
        user: {
            ...previous.user,
            ...updatedFields
        }
    }))}

    return (
        <AuthContext.Provider value={{ auth, loading, sessionError, login, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}