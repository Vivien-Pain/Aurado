import { createContext, useContext, useState, type ReactNode } from 'react';

interface AuthContextType {
    token: string | null;
    userId: string | null;
    login: (token: string, userId: string, userName?: string) => void;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    // Initialisation sécurisée : on vérifie que le token n'est pas la chaîne de texte "null" ou "undefined"
    const [token, setToken] = useState<string | null>(() => {
        const storedToken = localStorage.getItem('token');
        if (!storedToken || storedToken === 'null' || storedToken === 'undefined') {
            return null;
        }
        return storedToken;
    });

    const [userId, setUserId] = useState<string | null>(() => {
        const storedUserId = localStorage.getItem('userId');
        if (!storedUserId || storedUserId === 'null' || storedUserId === 'undefined') {
            return null;
        }
        return storedUserId;
    });

    const login = (newToken: string, newUserId: string, newUserName?: string) => {
        localStorage.setItem('token', newToken);
        localStorage.setItem('userId', newUserId);
        if (newUserName) localStorage.setItem('userName', newUserName);

        setToken(newToken);
        setUserId(newUserId);
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('userName');

        setToken(null);
        setUserId(null);
    };

    return (
        <AuthContext.Provider value={{ token, userId, login, logout, isAuthenticated: !!token }}>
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