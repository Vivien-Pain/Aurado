/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from 'react';

interface AuthContextType {
    token: string | null;
    userId: string | null;
    isReadOnly: boolean;
    login: (token: string, userId: string, userName?: string, isReadOnly?: boolean) => void;
    logout: () => void;
    isAuthenticated: boolean;
    updateReadOnlyStatus: (status: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(() => {
        const storedToken = localStorage.getItem('token');
        if (!storedToken || storedToken === 'null' || storedToken === 'undefined') return null;
        return storedToken;
    });

    const [userId, setUserId] = useState<string | null>(() => {
        const storedUserId = localStorage.getItem('userId');
        if (!storedUserId || storedUserId === 'null' || storedUserId === 'undefined') return null;
        return storedUserId;
    });

    const [isReadOnly, setIsReadOnly] = useState<boolean>(() => {
        return localStorage.getItem('isReadOnly') === 'true';
    });

    const login = (newToken: string, newUserId: string, newUserName?: string, newIsReadOnly: boolean = false) => {
        localStorage.setItem('token', newToken);
        localStorage.setItem('userId', newUserId);
        if (newUserName) localStorage.setItem('userName', newUserName);
        localStorage.setItem('isReadOnly', String(newIsReadOnly));

        setToken(newToken);
        setUserId(newUserId);
        setIsReadOnly(newIsReadOnly);
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('userName');
        localStorage.removeItem('isReadOnly');

        setToken(null);
        setUserId(null);
        setIsReadOnly(false);
    };

    const updateReadOnlyStatus = (status: boolean) => {
        localStorage.setItem('isReadOnly', String(status));
        setIsReadOnly(status);
    };

    return (
        <AuthContext.Provider value={{ token, userId, isReadOnly, login, logout, isAuthenticated: !!token, updateReadOnlyStatus }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
    }
    return context;
}