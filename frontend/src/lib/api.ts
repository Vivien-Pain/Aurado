export const API_URL = import.meta.env.VITE_API_URL || 'https://mmi.unilim.fr/~pain11/SAE401/SAE401_CycleE/backend/public/api';
const BASE_PATH = "";

export const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('token');
    const headers: HeadersInit = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
};

const checkAuthError = (response: Response) => {
    if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('userName');
        window.location.href = `${BASE_PATH}/login`;
        throw new Error('Session expirée, veuillez vous reconnecter.');
    }
};

export interface User {
    id: number;
    email: string;
    displayName?: string;
    avatar?: string;
    roles?: string[];
    isReadOnly?: boolean;
    followersOnlyReplies?: boolean;
    isPrivate?: boolean;
    isFollowing?: boolean;
}

export interface Post {
    id: number;
    content: string;
    author: User;
    createdAt: string;
    replies?: Post[];
    isLiked: boolean;
    likeCount: number;
    retweetCount?: number;
    originalPostId?: number | null;
    mediaUrls?: string[];
    parentId?: number | null;
    isPinned?: boolean;
    isLocked?: boolean;
}

export interface ProfileData {
    postsCount: number;
    id: number;
    displayName?: string;
    email?: string;
    avatar?: string;
    banner?: string;
    bio?: string;
    location?: string;
    website?: string;
    isFollowing: boolean;
    hasPendingFollowRequest: boolean;
    isBlocked: boolean;
    isReadOnly: boolean;
    followersOnlyReplies: boolean;
    isPrivate: boolean;
    followersCount: number;
    followingCount: number;
}

export interface BlockedUser {
    id: number;
    displayName: string;
    avatar: string;
}

export interface NotificationItem {
    id: number;
    type: 'like' | 'retweet' | 'reply' | 'follow' | 'mention' | 'follow_request' | 'follow_accepted' | 'follow_rejected';
    isRead: boolean;
    createdAt: string;
    sender: {
        id: number;
        displayName: string;
        avatar?: string;
    };
    post?: {
        id: number;
        content: string;
    };
}

export const fetchPosts = async (
    limit = 10,
    offset = 0,
    feedType = 'global',
    userId?: string,
    q?: string,
    type?: string,
    date?: string
): Promise<Post[]> => {
    let url = `${API_URL}/posts?limit=${limit}&offset=${offset}&feedType=${feedType}`;
    if (userId) url += `&user=${userId}`;
    if (q) url += `&q=${encodeURIComponent(q)}`;
    if (type) url += `&type=${encodeURIComponent(type)}`;
    if (date) url += `&date=${encodeURIComponent(date)}`;

    const response = await fetch(url, { method: 'GET', headers: getAuthHeaders() });
    checkAuthError(response);

    if (!response.ok) throw new Error('Erreur de récupération des posts');
    return response.json();
};

export const createPost = async (contentOrFormData: string | FormData, parentId?: number, isLocked?: boolean): Promise<Post> => {
    const headers = getAuthHeaders() as Record<string, string>;
    let body: BodyInit;

    if (contentOrFormData instanceof FormData) {
        delete headers['Content-Type'];
        if (parentId) contentOrFormData.append('parentId', String(parentId));
        if (isLocked) contentOrFormData.append('isLocked', 'true');
        body = contentOrFormData;
    } else {
        const payload: Record<string, unknown> = { content: contentOrFormData };
        if (parentId) payload.parentId = parentId;
        if (isLocked) payload.isLocked = true;
        body = JSON.stringify(payload);
    }

    const response = await fetch(`${API_URL}/posts`, {
        method: 'POST',
        headers,
        body,
    });

    checkAuthError(response);

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur de création');
    }
    return response.json();
};

export const editPost = async (id: number, formData: FormData): Promise<Post> => {
    const headers = getAuthHeaders() as Record<string, string>;
    delete headers['Content-Type'];

    const response = await fetch(`${API_URL}/posts/${id}`, {
        method: 'POST',
        headers: headers,
        body: formData
    });

    checkAuthError(response);

    if (!response.ok) throw new Error('Erreur lors de la modification');
    return response.json();
};

export const deletePost = async (id: number): Promise<void> => {
    const response = await fetch(`${API_URL}/posts/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok && response.status !== 204) throw new Error('Erreur de suppression');
};

export const toggleLikePost = async (id: number): Promise<{isLiked: boolean, likeCount: number}> => {
    const response = await fetch(`${API_URL}/posts/${id}/like`, { method: 'POST', headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de l\'action like');
    }
    return response.json();
};

export const togglePinPost = async (id: number): Promise<{isPinned: boolean}> => {
    const response = await fetch(`${API_URL}/posts/${id}/pin`, { method: 'POST', headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de l\'épinglage');
    }
    return response.json();
};

export const toggleLockPost = async (id: number): Promise<{isLocked: boolean}> => {
    const response = await fetch(`${API_URL}/posts/${id}/lock`, { method: 'POST', headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors du verrouillage');
    }
    return response.json();
};

export const retweetPost = async (id: number, comment?: string): Promise<Post> => {
    const response = await fetch(`${API_URL}/posts/${id}/retweet`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ comment })
    });
    checkAuthError(response);
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors du retweet');
    }
    return response.json();
};

export const getUserProfile = async (id: string | number): Promise<ProfileData> => {
    const response = await fetch(`${API_URL}/profiles/${id}`, { headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) throw new Error('Profil introuvable');
    return response.json();
};

export const toggleFollowUser = async (id: string | number) => {
    const response = await fetch(`${API_URL}/profiles/${id}/follow`, { method: 'POST', headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de l\'action follow');
    }
    return response.json();
};

export const acceptFollowRequest = async (userId: number) => {
    const response = await fetch(`${API_URL}/profiles/requests/${userId}/accept`, { method: 'POST', headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) throw new Error('Erreur lors de l\'acceptation');
    return response.json();
};

export const rejectFollowRequest = async (userId: number) => {
    const response = await fetch(`${API_URL}/profiles/requests/${userId}/reject`, { method: 'POST', headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) throw new Error('Erreur lors du refus');
    return response.json();
};

export const toggleBlockUser = async (id: string | number) => {
    const response = await fetch(`${API_URL}/profiles/${id}/block`, { method: 'POST', headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de l\'action block');
    }
    return response.json();
};

export const getBlockedUsers = async (id: string | number): Promise<BlockedUser[]> => {
    const response = await fetch(`${API_URL}/profiles/${id}/blocked`, { headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) throw new Error('Erreur de récupération des utilisateurs bloqués');
    return response.json();
};

export const updateUserProfile = async (id: string | number, data: Partial<ProfileData> | FormData) => {
    const isFormData = data instanceof FormData;
    const headers = getAuthHeaders() as Record<string, string>;

    if (isFormData) {
        delete headers['Content-Type'];
    }

    const response = await fetch(`${API_URL}/profiles/${id}/edit`, {
        method: 'POST',
        headers,
        body: isFormData ? data : JSON.stringify(data)
    });

    checkAuthError(response);
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de la mise à jour du profil');
    }
    return response.json();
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

export const getNotifications = async (): Promise<NotificationItem[]> => {
    const response = await fetch(`${API_URL}/notifications`, { headers: getAuthHeaders() });
    checkAuthError(response);
    if (!response.ok) throw new Error('Erreur de récupération des notifications');
    return response.json();
};

export const markNotificationAsRead = async (id: number): Promise<void> => {
    const response = await fetch(`${API_URL}/notifications/${id}/read`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        throw new Error('Erreur lors de la mise à jour de la notification');
    }
};

export const deleteNotification = async (id: number): Promise<void> => {
    const response = await fetch(`${API_URL}/notifications/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
    });
    checkAuthError(response);
    if (!response.ok && response.status !== 204) {
        throw new Error('Erreur lors de la suppression de la notification');
    }
};