import { useEffect, useState, useRef, useCallback, type FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { Button } from '../components/ui/button';
import { ArrowLeft, Loader2, Settings, X, CheckCircle2, UserX, Home, Lock } from 'lucide-react';
import { PostList } from '../components/feed/PostList';
import { useAuth } from '../../lib/AuthContext';
import {
    getUserProfile,
    toggleFollowUser,
    toggleBlockUser,
    getBlockedUsers,
    updateUserProfile,
    type ProfileData,
    type BlockedUser
} from '../../lib/api';
import { getMediaUrl } from '../../lib/formatters';
import { motion, AnimatePresence } from 'motion/react';
import { SettingsMenu } from '../components/profile/SettingsMenu';
import { BlockedUsersModal } from '../components/profile/BlockedUsersModal';
import { EditProfileModal } from '../components/profile/EditProfileModal';

const ANIM_X = 50;

export function ProfilePage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { userId: currentUserId, logout, updateReadOnlyStatus } = useAuth();

    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
    const [autoRefresh, setAutoRefresh] = useState<boolean>(() => localStorage.getItem('autoRefresh') === 'true');
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [editForm, setEditForm] = useState({
        bio: '',
        location: '',
        website: '',
        avatarUrl: '',
        bannerUrl: '',
        followersOnlyReplies: false,
        isPrivate: false
    });

    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [bannerFile, setBannerFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string>('');
    const [bannerPreview, setBannerPreview] = useState<string>('');
    const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
    const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
    const [loadingBlocked, setLoadingBlocked] = useState(false);

    const menuRef = useRef<HTMLDivElement>(null);
    const isOwnProfile = String(currentUserId) === String(id);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsSettingsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchProfile = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const data = await getUserProfile(id);
            setProfile(data);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Profil introuvable');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    const handleToggleFollow = async () => {
        if (!id) return;
        try {
            const data = await toggleFollowUser(id);
            setProfile((prev) => prev ? { ...prev, isFollowing: data.isFollowing, hasPendingFollowRequest: data.hasPendingFollowRequest, followersCount: data.followersCount } : null);
        } catch (err: unknown) {
            setActionError(err instanceof Error ? err.message : "Une erreur est survenue.");
            setTimeout(() => setActionError(null), 4000);
        }
    };

    const handleToggleBlock = async () => {
        if (!id) return;
        try {
            const data = await toggleBlockUser(id);
            setProfile((prev) => prev ? { ...prev, isBlocked: data.isBlocked, isFollowing: data.isFollowing, hasPendingFollowRequest: false, followersCount: data.followersCount } : null);
        } catch (err: unknown) {
            setActionError(err instanceof Error ? err.message : "Une erreur est survenue.");
            setTimeout(() => setActionError(null), 4000);
        }
    };

    const handleToggleReadOnly = async () => {
        if (!id || !profile) return;
        try {
            const newReadOnlyState = !profile.isReadOnly;
            const response = await updateUserProfile(id, { isReadOnly: newReadOnlyState });

            if (response && response.user) {
                setProfile(prev => prev ? { ...prev, isReadOnly: response.user.isReadOnly } : null);
                setSuccessMessage(`Mode lecture seule ${response.user.isReadOnly ? 'activé' : 'désactivé'}`);

                // Mettre à jour le contexte global si c'est notre propre profil
                if (isOwnProfile) {
                    updateReadOnlyStatus(response.user.isReadOnly);
                }
            }
            setTimeout(() => setSuccessMessage(null), 4000);
        } catch (err: unknown) {
            setActionError(err instanceof Error ? err.message : "Erreur lors du changement de mode.");
            setTimeout(() => setActionError(null), 4000);
        }
    };

    const handleOpenBlockedModal = async () => {
        if (!id) return;
        setIsBlockedModalOpen(true);
        setLoadingBlocked(true);
        try {
            const data = await getBlockedUsers(id);
            setBlockedUsers(data);
        } catch (err: unknown) {
            setActionError(err instanceof Error ? err.message : "Erreur de chargement des utilisateurs bloqués");
        } finally {
            setLoadingBlocked(false);
        }
    };

    const handleUnblockUserFromList = async (userIdToUnblock: number) => {
        try {
            await toggleBlockUser(userIdToUnblock);
            setBlockedUsers(prev => prev.filter(u => u.id !== userIdToUnblock));
        } catch (err: unknown) {
            setActionError(err instanceof Error ? err.message : "Erreur lors du déblocage");
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const toggleAutoRefresh = () => {
        const val = !autoRefresh;
        setAutoRefresh(val);
        localStorage.setItem('autoRefresh', String(val));
    };

    const handleOpenEditModal = () => {
        setEditForm({
            bio: profile?.bio || '',
            location: profile?.location || '',
            website: profile?.website || '',
            avatarUrl: profile?.avatar && profile.avatar.startsWith('http') ? profile.avatar : '',
            bannerUrl: profile?.banner && profile.banner.startsWith('http') ? profile.banner : '',
            followersOnlyReplies: profile?.followersOnlyReplies || false,
            isPrivate: profile?.isPrivate || false,
        });
        setAvatarFile(null);
        setBannerFile(null);

        setAvatarPreview(getMediaUrl(profile?.avatar));
        setBannerPreview(getMediaUrl(profile?.banner));
        setIsEditModalOpen(true);
    };

    const handleAvatarChange = (file: File | null) => {
        setAvatarFile(file);
        if (file) {
            setAvatarPreview(URL.createObjectURL(file));
            setEditForm(prev => ({ ...prev, avatarUrl: '' }));
        }
    };

    const handleBannerChange = (file: File | null) => {
        setBannerFile(file);
        if (file) {
            setBannerPreview(URL.createObjectURL(file));
            setEditForm(prev => ({ ...prev, bannerUrl: '' }));
        }
    };

    const handleEditSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!id) return;
        setIsSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('bio', editForm.bio);
            formData.append('location', editForm.location);
            formData.append('website', editForm.website);
            formData.append('avatarUrl', editForm.avatarUrl);
            formData.append('bannerUrl', editForm.bannerUrl);

            formData.append('followersOnlyReplies', String(editForm.followersOnlyReplies));
            formData.append('isPrivate', String(editForm.isPrivate));

            if (avatarFile) formData.append('avatar', avatarFile);
            if (bannerFile) formData.append('banner', bannerFile);

            const data = await updateUserProfile(id, formData);
            setProfile(prev => prev ? { ...prev, ...data.user } : null);
            setIsEditModalOpen(false);
            setSuccessMessage('Profil mis à jour avec succès');
            setTimeout(() => setSuccessMessage(null), 4000);
        } catch (err: unknown) {
            setActionError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return <div className="flex justify-center items-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-brand" /></div>;
    }

    if (error || !profile) {
        return (
            <motion.div initial={{ opacity: 0, x: ANIM_X }} animate={{ opacity: 1, x: 0 }} className="flex-1 w-full max-w-2xl mx-auto border-x border-gray-100 min-h-screen bg-white flex flex-col relative">
                <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md px-4 py-2 flex items-center border-b border-gray-100">
                    <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
                        <ArrowLeft size={20} className="text-gray-900" />
                    </Button>
                    <h2 className="ml-4 text-xl font-bold text-gray-900 leading-tight">Profil</h2>
                </header>

                <div className="flex-1 flex flex-col items-center justify-center p-8">
                    <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                        <UserX size={48} className="text-gray-300" />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900 mb-3 text-center">Ce compte n'existe pas</h2>
                    <p className="text-gray-500 text-center mb-8 max-w-sm">
                        Essayez d'effectuer une autre recherche ou retournez au fil d'actualité.
                    </p>
                    <Button onClick={() => navigate('/')} className="rounded-full px-8 h-12 text-base font-bold bg-brand text-white hover:bg-brand/90">
                        <Home className="mr-2" size={20} /> Retour à l'accueil
                    </Button>
                </div>
            </motion.div>
        );
    }

    const displayName = profile.displayName || profile.email?.split('@')[0];
    const hideContent = profile.isPrivate && !profile.isFollowing && !isOwnProfile;

    return (
        <motion.div initial={{ opacity: 0, x: ANIM_X }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }} className="flex-1 w-full max-w-2xl mx-auto border-x border-gray-100 min-h-screen bg-white relative">
            <AnimatePresence>
                {successMessage && (
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-green-500 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-2 font-medium">
                        <CheckCircle2 size={20} />{successMessage}
                    </motion.div>
                )}
                {actionError && (
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-red-500 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-2 font-medium">
                        <X size={20} />{actionError}
                    </motion.div>
                )}
            </AnimatePresence>

            <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md px-4 py-2 flex items-center justify-between border-b border-gray-100">
                <div className="flex items-center gap-6">
                    <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
                        <ArrowLeft size={20} className="text-gray-900" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-xl font-bold text-gray-900 leading-tight">{displayName}</h2>
                        <p className="text-sm text-gray-500">{profile.postsCount ?? 0} posts</p>
                    </div>
                </div>

                {isOwnProfile && (
                    <div className="relative" ref={menuRef}>
                        <Button variant="ghost" size="icon" onClick={() => setIsSettingsMenuOpen(!isSettingsMenuOpen)} className="rounded-full text-gray-500 hover:text-brand">
                            <Settings size={22} />
                        </Button>
                        <AnimatePresence>
                            {isSettingsMenuOpen && (
                                <SettingsMenu
                                    autoRefresh={autoRefresh}
                                    onToggleRefresh={toggleAutoRefresh}
                                    onLogout={handleLogout}
                                    onClose={() => setIsSettingsMenuOpen(false)}
                                    onOpenEdit={handleOpenEditModal}
                                    onOpenBlocked={handleOpenBlockedModal}
                                    isReadOnly={!!profile.isReadOnly}
                                    onToggleReadOnly={handleToggleReadOnly}
                                />
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </header>

            <ProfileHeader profile={profile} isOwnProfile={isOwnProfile} onToggleFollow={handleToggleFollow} onToggleBlock={handleToggleBlock} onOpenEdit={handleOpenEditModal} />

            <div className="pt-6 px-4 pb-20 bg-white min-h-[50vh]">
                {hideContent ? (
                    <div className="flex flex-col items-center justify-center p-10 text-center border border-gray-100 rounded-3xl bg-gray-50">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm">
                            <Lock size={32} className="text-gray-400" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Ce compte est privé</h3>
                        <p className="text-gray-500 text-sm max-w-sm">
                            Seuls les abonnés approuvés ont accès aux publications et au profil complet de cet utilisateur.
                        </p>
                    </div>
                ) : (
                    <PostList userId={id} />
                )}
            </div>

            <AnimatePresence>
                {isBlockedModalOpen && (
                    <BlockedUsersModal blockedUsers={blockedUsers} loading={loadingBlocked} onClose={() => setIsBlockedModalOpen(false)} onUnblock={handleUnblockUserFromList} />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isEditModalOpen && (
                    <EditProfileModal
                        editForm={editForm}
                        setEditForm={setEditForm}
                        onAvatarChange={handleAvatarChange}
                        onBannerChange={handleBannerChange}
                        avatarPreview={avatarPreview}
                        bannerPreview={bannerPreview}
                        isSubmitting={isSubmitting}
                        onSubmit={handleEditSubmit}
                        onClose={() => setIsEditModalOpen(false)}
                    />
                )}
            </AnimatePresence>
        </motion.div>
    );
}