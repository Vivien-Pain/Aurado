import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { ArrowLeft, Loader2, LogOut, Settings, Edit2, Clock, X, CheckCircle2 } from 'lucide-react';
import { PostList } from '../components/feed/PostList';
import { API_URL, getAuthHeaders } from '../../lib/api';
import { motion, AnimatePresence } from 'motion/react';

const ANIM_X = 50;
const MODAL_Y = -10;

interface ProfileData {
    id: number;
    displayName?: string;
    email?: string;
    avatar?: string;
    banner?: string;
    bio?: string;
    location?: string;
    website?: string;
    isFollowing?: boolean;
    followersCount?: number;
    followingCount?: number;
}

const SettingsMenu = ({
                          autoRefresh, onToggleRefresh, onLogout, onClose, onOpenEdit
                      }: {
    autoRefresh: boolean, onToggleRefresh: () => void, onLogout: () => void, onClose: () => void, onOpenEdit: () => void
}) => (
    <motion.div
        initial={{ opacity: 0, scale: 0.95, y: MODAL_Y }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: MODAL_Y }}
        transition={{ duration: 0.15 }}
        className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden"
    >
        <button
            onClick={onToggleRefresh}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
        >
            <div className="flex items-center gap-3">
                <Clock size={18} className={autoRefresh ? 'text-brand' : 'text-gray-500'} />
                <span className="font-medium">Auto-refresh (30s)</span>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors ${autoRefresh ? 'bg-brand-light text-brand' : 'bg-gray-100 text-gray-500'}`}>
                {autoRefresh ? 'ON' : 'OFF'}
            </span>
        </button>
        <div className="h-px bg-gray-100 my-1 mx-2"></div>
        <button onClick={() => { onOpenEdit(); onClose(); }} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left">
            <Edit2 size={18} className="text-gray-500" />
            <span className="font-medium">Modifier profil</span>
        </button>
        <div className="h-px bg-gray-100 my-1 mx-2"></div>
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors text-left">
            <LogOut size={18} />
            <span className="font-medium">Déconnexion</span>
        </button>
    </motion.div>
);

export function ProfilePage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
    const [autoRefresh, setAutoRefresh] = useState<boolean>(() => localStorage.getItem('autoRefresh') === 'true');
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editForm, setEditForm] = useState({
        bio: '',
        avatar: '',
        banner: '',
        location: '',
        website: ''
    });

    const menuRef = useRef<HTMLDivElement>(null);
    const currentUserId = localStorage.getItem('userId');
    const isOwnProfile = currentUserId === id;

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
        const response = await fetch(`${API_URL}/profiles/${id}`, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error('Profil introuvable');
        const data: ProfileData = await response.json();
        setProfile(data);
        setLoading(false);
    }, [id]);

    useEffect(() => {
        fetchProfile().catch(err => {
            setError(err instanceof Error ? err.message : 'Erreur inconnue');
            setLoading(false);
        });
    }, [fetchProfile]);

    const handleToggleFollow = async () => {
        if (!id) return;
        try {
            const response = await fetch(`${API_URL}/profiles/${id}/follow`, {
                method: 'POST',
                headers: getAuthHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setProfile((prev) => prev ? { ...prev, isFollowing: data.isFollowing, followersCount: data.followersCount } : null);
            }
        } catch (err: unknown) {
            console.error('Erreur lors de l\'abonnement', err);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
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
            avatar: profile?.avatar && profile.avatar !== 'https://github.com/shadcn.png' ? profile.avatar : '',
            banner: profile?.banner && profile.banner !== 'https://images.unsplash.com/photo-1614850523459-c2f4c699c52e' ? profile.banner : '',
            location: profile?.location || '',
            website: profile?.website || ''
        });
        setIsEditModalOpen(true);
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const response = await fetch(`${API_URL}/profiles/${id}/edit`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify(editForm)
            });

            if (!response.ok) {
                throw new Error('Erreur lors de la modification');
            }

            const data = await response.json();

            setProfile(prev => prev ? { ...prev, ...data.user } : null);
            setIsEditModalOpen(false);

            setSuccessMessage(data.message || 'Profil mis à jour avec succès');
            setTimeout(() => setSuccessMessage(null), 4000);

        } catch (err) {
            console.error(err);
            alert("Erreur lors de l'enregistrement des modifications.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-brand" /></div>;
    if (error || !profile) return <div className="text-center p-8 text-red-500 font-bold">Erreur : {error}</div>;

    const displayName = profile.displayName || profile.email?.split('@')[0];

    return (
        <motion.div
            initial={{ opacity: 0, x: ANIM_X }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="flex-1 w-full max-w-2xl mx-auto border-x border-gray-100 min-h-screen bg-white relative"
        >
            <AnimatePresence>
                {successMessage && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-green-500 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-2 font-medium"
                    >
                        <CheckCircle2 size={20} />
                        {successMessage}
                    </motion.div>
                )}
            </AnimatePresence>

            <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md px-4 py-2 flex items-center justify-between border-b border-gray-100">
                <div className="flex items-center gap-6">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <ArrowLeft size={20} className="text-gray-900" />
                    </button>
                    <div className="flex flex-col">
                        <h2 className="text-xl font-bold text-gray-900 leading-tight">{displayName}</h2>
                        <p className="text-[13px] text-gray-500">posts</p>
                    </div>
                </div>

                {isOwnProfile && (
                    <div className="relative" ref={menuRef}>
                        <button
                            onClick={() => setIsSettingsMenuOpen(!isSettingsMenuOpen)}
                            className="p-2 text-gray-500 hover:text-brand hover:bg-gray-50 rounded-full transition-all"
                            title="Paramètres"
                        >
                            <Settings size={22} />
                        </button>
                        <AnimatePresence>
                            {isSettingsMenuOpen && (
                                <SettingsMenu
                                    autoRefresh={autoRefresh}
                                    onToggleRefresh={toggleAutoRefresh}
                                    onLogout={handleLogout}
                                    onClose={() => setIsSettingsMenuOpen(false)}
                                    onOpenEdit={handleOpenEditModal}
                                />
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </header>

            <ProfileHeader
                profile={profile}
                isOwnProfile={isOwnProfile}
                onToggleFollow={handleToggleFollow}
                onOpenEdit={handleOpenEditModal}
            />

            <div className="pt-6 px-4 pb-20 bg-white min-h-[50vh]">
                <PostList userId={id} />
            </div>

            <AnimatePresence>
                {isEditModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                                <h3 className="text-xl font-bold text-gray-900">Modifier le profil</h3>
                                <button onClick={() => setIsEditModalOpen(false)} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="overflow-y-auto p-6">
                                <form id="edit-profile-form" onSubmit={handleEditSubmit} className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                                        <textarea
                                            value={editForm.bio}
                                            onChange={(e) => setEditForm({...editForm, bio: e.target.value})}
                                            className="w-full rounded-xl border-gray-200 border p-3 text-sm focus:border-brand focus:ring-1 focus:ring-brand outline-none resize-none min-h-[100px]"
                                            placeholder="Parlez-nous de vous..."
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">URL Photo de profil</label>
                                        <input
                                            type="url"
                                            value={editForm.avatar}
                                            onChange={(e) => setEditForm({...editForm, avatar: e.target.value})}
                                            className="w-full rounded-xl border-gray-200 border p-3 text-sm focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                                            placeholder="https://exemple.com/mon-avatar.jpg"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">URL Bannière</label>
                                        <input
                                            type="url"
                                            value={editForm.banner}
                                            onChange={(e) => setEditForm({...editForm, banner: e.target.value})}
                                            className="w-full rounded-xl border-gray-200 border p-3 text-sm focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                                            placeholder="https://exemple.com/ma-banniere.jpg"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Localisation</label>
                                            <input
                                                type="text"
                                                value={editForm.location}
                                                onChange={(e) => setEditForm({...editForm, location: e.target.value})}
                                                className="w-full rounded-xl border-gray-200 border p-3 text-sm focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                                                placeholder="Paris, France"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Site Web</label>
                                            <input
                                                type="url"
                                                value={editForm.website}
                                                onChange={(e) => setEditForm({...editForm, website: e.target.value})}
                                                className="w-full rounded-xl border-gray-200 border p-3 text-sm focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                                                placeholder="https://mon-site.com"
                                            />
                                        </div>
                                    </div>
                                </form>
                            </div>

                            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsEditModalOpen(false)}
                                    className="px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded-xl transition-colors"
                                >
                                    Annuler
                                </button>
                                <button
                                    form="edit-profile-form"
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="px-5 py-2.5 text-sm font-medium bg-black text-white hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors flex items-center gap-2"
                                >
                                    {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Enregistrer'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}