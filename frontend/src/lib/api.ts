export const API_URL = 'https://mmi.unilim.fr/~pain11/SAE401/SAE401_CycleB/backend/public/api';

export const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
};