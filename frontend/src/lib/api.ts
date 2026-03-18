export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('token');

    if (token) {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        };
    }

    return {
        'Content-Type': 'application/json'
    };
};