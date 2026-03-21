export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('token');
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

export interface User {
    id: number;
    email: string;
    displayName?: string;
    avatar?: string;
    roles: string[];
}

export interface Post {
    id: number;
    content: string;
    author: User;
    createdAt: string;
    replies?: Post[];
    isLiked?: boolean;
    likeCount?: number;
    mediaUrl?: string;
}

export const fetchPosts = async (): Promise<Post[]> => {
    const response = await fetch(`${API_URL}/posts`, {
        method: 'GET',
        headers: getAuthHeaders(),
    });
    if (!response.ok) {
        throw new Error('Erreur lors de la récupération des posts');
    }
    return response.json();
};

export const createPost = async (content: string, parentId?: number): Promise<Post> => {
    const payload = parentId ? { content, parentId } : { content };
    const response = await fetch(`${API_URL}/posts`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        throw new Error('Erreur lors de la création du post');
    }
    return response.json();
};

export const deletePost = async (id: number): Promise<void> => {
    const response = await fetch(`${API_URL}/posts/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
    });
    if (!response.ok) {
        throw new Error('Erreur lors de la suppression du post');
    }
};

export const getCurrentUser = async (): Promise<User> => {
    const response = await fetch(`${API_URL}/profile`, {
        method: 'GET',
        headers: getAuthHeaders(),
    });
    if (!response.ok) {
        throw new Error('Erreur lors de la récupération du profil');
    }
    return response.json();
};

export const toggleLikePost = async (id: number): Promise<{isLiked: boolean, likeCount: number}> => {
    const response = await fetch(`${API_URL}/posts/${id}/like`, {
        method: 'POST',
        headers: getAuthHeaders(),
    });
    if (!response.ok) {
        throw new Error('Erreur lors de l\'action like');
    }
    return response.json();
};