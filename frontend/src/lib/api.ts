export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const BASE_URL = API_URL.replace(/\/api$/, '');
export const fixImageUrl = (url?: string): string | undefined => {
    if (!url) return url;

    if (url.includes('localhost:8080')) {
        return url.replace('http://localhost:8080', BASE_URL);
    }
    if (url.startsWith('/uploads/')) {
        return `${BASE_URL}${url}`;
    }

    return url;
};

const fixMediaUrl = (url: string): string => {
    if (url.includes('localhost:8080')) {
        return url.replace('http://localhost:8080', '');
    }
    return url;
};

const fixPostData = (post: Post): Post => ({
    ...post,
    author: {
        ...post.author,
        avatar: fixImageUrl(post.author.avatar)
    },
    mediaUrls: post.mediaUrls?.map(fixMediaUrl),
    replies: post.replies?.map(fixPostData)
});

export const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('token');
    const headers: HeadersInit = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
};

export interface User {
    id: number;
    email: string;
    displayName?: string;
    avatar?: string;
    roles?: string[];
}

export interface Post {
    id: number;
    content: string;
    author: User;
    createdAt: string;
    replies?: Post[];
    isLiked?: boolean;
    likeCount?: number;
    mediaUrls?: string[];
    parentId?: number | null;
}

export interface ProfileData {
    id: number;
    displayName?: string;
    email?: string;
    avatar?: string;
    banner?: string;
    bio?: string;
    location?: string;
    website?: string;
    isFollowing?: boolean;
    isBlocked?: boolean;
    followersCount?: number;
    followingCount?: number;
}

export interface BlockedUser {
    id: number;
    displayName: string;
    avatar: string;
}

export const fetchPosts = async (limit = 10, offset = 0, feedType = 'global', userId?: string): Promise<Post[]> => {
    let url = `${API_URL}/posts?limit=${limit}&offset=${offset}&feedType=${feedType}`;
    if (userId) url += `&user=${userId}`;

    const response = await fetch(url, { method: 'GET', headers: getAuthHeaders() });
    if (!response.ok) throw new Error('Erreur de récupération des posts');
    const data: Post[] = await response.json();

    // On nettoie toutes les URLs des posts reçus
    return data.map(fixPostData);
};

export const createPost = async (contentOrFormData: string | FormData, parentId?: number): Promise<Post> => {
    const headers = getAuthHeaders() as Record<string, string>;
    let body: BodyInit;

    if (contentOrFormData instanceof FormData) {
        delete headers['Content-Type'];
        if (parentId) contentOrFormData.append('parentId', String(parentId));
        body = contentOrFormData;
    } else {
        const payload = parentId ? { content: contentOrFormData, parentId } : { content: contentOrFormData };
        body = JSON.stringify(payload);
    }

    const response = await fetch(`${API_URL}/posts`, {
        method: 'POST',
        headers,
        body,
    });

    if (!response.ok) throw new Error('Erreur de création');
    const data = await response.json();

    return fixPostData(data);
};

export const editPost = async (id: number, formData: FormData): Promise<Post> => {
    const headers = getAuthHeaders() as Record<string, string>;
    delete headers['Content-Type'];

    const response = await fetch(`${API_URL}/posts/${id}/edit`, {
        method: 'POST',
        headers: headers,
        body: formData
    });
    if (!response.ok) throw new Error('Erreur lors de la modification');
    const data = await response.json();

    return fixPostData(data);
};

export const deletePost = async (id: number): Promise<void> => {
    const response = await fetch(`${API_URL}/posts/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
    if (!response.ok && response.status !== 204) throw new Error('Erreur de suppression');
};

export const toggleLikePost = async (id: number): Promise<{isLiked: boolean, likeCount: number}> => {
    const response = await fetch(`${API_URL}/posts/${id}/like`, { method: 'POST', headers: getAuthHeaders() });
    if (!response.ok) throw new Error('Erreur action like');
    return response.json();
};

export const getUserProfile = async (id: string | number): Promise<ProfileData> => {
    const response = await fetch(`${API_URL}/profiles/${id}`, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error('Profil introuvable');
    const data = await response.json();

    return {
        ...data,
        avatar: fixImageUrl(data.avatar),
        banner: fixImageUrl(data.banner)
    };
};

export const toggleFollowUser = async (id: string | number) => {
    const response = await fetch(`${API_URL}/profiles/${id}/follow`, { method: 'POST', headers: getAuthHeaders() });
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de l\'action follow');
    }
    return response.json();
};

export const toggleBlockUser = async (id: string | number) => {
    const response = await fetch(`${API_URL}/profiles/${id}/block`, { method: 'POST', headers: getAuthHeaders() });
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de l\'action block');
    }
    return response.json();
};

export const getBlockedUsers = async (id: string | number): Promise<BlockedUser[]> => {
    const response = await fetch(`${API_URL}/profiles/${id}/blocked`, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error('Erreur de récupération des utilisateurs bloqués');
    const data = await response.json();

    // On nettoie les avatars de la liste des bloqués
    return data.map((u: BlockedUser) => ({ ...u, avatar: fixImageUrl(u.avatar) }));
};

export const updateUserProfile = async (id: string | number, data: any) => {
    const headers = getAuthHeaders() as Record<string, string>;
    delete headers['Content-Type'];

    const formData = new FormData();
    Object.keys(data).forEach(key => {
        if (data[key] !== undefined && data[key] !== null) {
            formData.append(key, data[key]);
        }
    });

    const response = await fetch(`${API_URL}/profiles/${id}/edit`, {
        method: 'POST',
        headers,
        body: formData
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de la mise à jour du profil');
    }

    const result = await response.json();
    window.location.reload();
    return result;
};

export const registerUser = async (data: Record<string, string>) => {
    const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.errors?.[0] || result.message || "Erreur lors de l'inscription.");
    }
    return result;
};