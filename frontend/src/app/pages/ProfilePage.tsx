import { useEffect, useState, useRef, useCallback, type FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { ArrowLeft, Loader2, LogOut, Settings, Edit2, Clock, X, ShieldBan, CheckCircle2 } from 'lucide-react';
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
    isBlocked?: boolean;
    followersCount?: number;
    followingCount?: number;
}

interface BlockedUser {
    id: number;
    displayName: string;
    avatar: string;
}

interface SettingsMenuProps {
    autoRefresh: boolean;
    onToggleRefresh: () => void;
    onLogout: () => void;
    onClose: () => void;
    onOpenEdit: () => void;
    onOpenBlocked: () => void;
}

const SettingsMenu = ({ autoRefresh, onToggleRefresh, onLogout, onClose, onOpenEdit, onOpenBlocked }: SettingsMenuProps) => (
    <motion.div initial={{ opacity: 0, scale: 0.95, y: MODAL_Y }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: MODAL_Y }} transition={{ duration: 0.15 }} className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden">
        <button onClick={onToggleRefresh} className="w-full flex items-center justify-between px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left">
            <div className="flex items-center gap-3">
                <Clock size={18} className={autoRefresh ? 'text-brand' : 'text-gray-500'} />
                <span className="font-medium">Auto-refresh (30s)</span>
            </div>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full transition-colors ${autoRefresh ? 'bg-brand-light text-brand' : 'bg-gray-100 text-gray-500'}`}>
                {autoRefresh ? 'ON' : 'OFF'}
            </span>
        </button>
        <div className="h-px bg-gray-100 my-1 mx-2"></div>
        <button onClick={() => { onOpenEdit(); onClose(); }} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left">
            <Edit2 size={18} className="text-gray-500" />
            <span className="font-medium">Modifier profil</span>
        </button>
        <button onClick={() => { onOpenBlocked(); onClose(); }} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left">
            <ShieldBan size={18} className="text-gray-500" />
            <span className="font-medium">Comptes bloqués</span>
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
    // ✅ Correction des variables d'état (ajout de l'accesseur)
    const [actionError, setActionError] = useState<string | null>(null);
    const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
    // ✅ Ajout du setter pour autoRefresh
    const [autoRefresh, setAutoRefresh] = useState<boolean>(() => localStorage.getItem('autoRefresh') === 'true');
    // ✅ Ajout de l'accesseur successMessage
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editForm, setEditForm] = useState({ bio: '', avatar: '', banner: '', location: '', website: '' });

    const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
    // ✅ Correction : Ajout des setters
    const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
    const [loadingBlocked, setLoadingBlocked] = useState(false);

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
            const response = await fetch(`${API_URL}/profiles/${id}/follow`, { method: 'POST', headers: getAuthHeaders() });
            if (response.ok) {
                const data = await response.json();
                setProfile((prev) => prev ? { ...prev, isFollowing: data.isFollowing, followersCount: data.followersCount } : null);
            } else {
                const errData = await response.json();
                setActionError(errData.error || "Une erreur est survenue.");
                setTimeout(() => setActionError(null), 4000);
            }
        } catch (err) {
            setActionError("Impossible de se connecter au serveur.");
            setTimeout(() => setActionError(null), 4000);
        }
    };

    const handleToggleBlock = async () => {
        if (!id) return;
        try {
            const response = await fetch(`${API_URL}/profiles/${id}/block`, { method: 'POST', headers: getAuthHeaders() });
            if (response.ok) {
                const data = await response.json();
                setProfile((prev) => prev ? { ...prev, isBlocked: data.isBlocked, isFollowing: data.isFollowing, followersCount: data.followersCount } : null);
            } else {
                const errData = await response.json();
                setActionError(errData.error || "Une erreur est survenue.");
                setTimeout(() => setActionError(null), 4000);
            }
        } catch (err) {
            setActionError("Impossible de se connecter au serveur.");
            setTimeout(() => setActionError(null), 4000);
        }
    };

    const handleOpenBlockedModal = async () => {
        setIsBlockedModalOpen(true);
        setLoadingBlocked(true);
        try {
            const res = await fetch(`${API_URL}/profiles/${id}/blocked`, { headers: getAuthHeaders() });
            if (res.ok) {
                const data = await res.json();
                setBlockedUsers(data);
            }
        } catch (e) {
            setActionError("Erreur de chargement des utilisateurs bloqués");
        } finally {
            setLoadingBlocked(false);
        }
    };

    const handleUnblockUserFromList = async (userIdToUnblock: number) => {
        try {
            const res = await fetch(`${API_URL}/profiles/${userIdToUnblock}/block`, {
                method: 'POST',
                headers: getAuthHeaders()
            });
            if (res.ok) {
                setBlockedUsers(prev => prev.filter(u => u.id !== userIdToUnblock));
            }
        } catch (e) {
            setActionError("Erreur lors du déblocage");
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

    const handleEditSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const response = await fetch(`${API_URL}/profiles/${id}/edit`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify(editForm)
            });

            if (!response.ok) throw new Error('Erreur');
            const data = await response.json();
            setProfile(prev => prev ? { ...prev, ...data.user } : null);
            setIsEditModalOpen(false);
            setSuccessMessage('Profil mis à jour avec succès');
            setTimeout(() => setSuccessMessage(null), 4000);
        } catch (err) {
            setActionError("Erreur lors de l'enregistrement.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-brand" /></div>;
    if (error || !profile) return <div className="text-center p-8 text-red-500 font-bold">Erreur : {error}</div>;

    const displayName = profile.displayName || profile.email?.split('@')[0];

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
                        <p className="text-sm text-gray-500">posts</p>
                    </div>
                </div>

                {isOwnProfile && (
                    <div className="relative" ref={menuRef}>
                        <Button variant="ghost" size="icon" onClick={() => setIsSettingsMenuOpen(!isSettingsMenuOpen)} className="rounded-full text-gray-500 hover:text-brand">
                            <Settings size={22} />
                        </Button>
                        <AnimatePresence>
                            {isSettingsMenuOpen && (
                                <SettingsMenu autoRefresh={autoRefresh} onToggleRefresh={toggleAutoRefresh} onLogout={handleLogout} onClose={() => setIsSettingsMenuOpen(false)} onOpenEdit={handleOpenEditModal} onOpenBlocked={handleOpenBlockedModal} />
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </header>

            <ProfileHeader profile={profile} isOwnProfile={isOwnProfile} onToggleFollow={handleToggleFollow} onToggleBlock={handleToggleBlock} onOpenEdit={handleOpenEditModal} />

            <div className="pt-6 px-4 pb-20 bg-white min-h-[50vh]">
                <PostList userId={id} />
            </div>

            <AnimatePresence>
                {isBlockedModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
                            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2"><ShieldBan size={20} /> Comptes bloqués</h3>
                                <Button variant="ghost" size="icon" onClick={() => setIsBlockedModalOpen(false)} className="rounded-full"><X size={20} /></Button>
                            </div>
                            <div className="overflow-y-auto p-2">
                                {loadingBlocked ? (
                                    <div className="flex justify-center p-8"><Loader2 className="animate-spin text-brand" /></div>
                                ) : blockedUsers.length === 0 ? (
                                    <div className="text-center p-8 text-gray-500">Vous n'avez bloqué personne.</div>
                                ) : (
                                    <div className="flex flex-col divide-y divide-gray-50">
                                        {blockedUsers.map(u => (
                                            <div key={u.id} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                                                <div className="flex items-center gap-3">
                                                    <Avatar>
                                                        <AvatarImage src={u.avatar} />
                                                        <AvatarFallback>{u.displayName.charAt(0).toUpperCase()}</AvatarFallback>
                                                    </Avatar>
                                                    <span className="font-semibold text-gray-900">{u.displayName}</span>
                                                </div>
                                                <Button variant="outline" size="sm" onClick={() => handleUnblockUserFromList(u.id)} className="rounded-full">
                                                    Débloquer
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            <AnimatePresence>
                {isEditModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                                <h3 className="text-xl font-bold text-gray-900">Modifier le profil</h3>
                                <Button variant="ghost" size="icon" onClick={() => setIsEditModalOpen(false)} className="rounded-full"><X size={20} /></Button>
                            </div>
                            <div className="overflow-y-auto p-6">
                                <form id="edit-profile-form" onSubmit={handleEditSubmit} className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                                        <textarea value={editForm.bio} onChange={(e) => setEditForm({...editForm, bio: e.target.value})} className="w-full rounded-xl border-gray-200 border p-3 text-sm focus:border-brand focus:ring-1 focus:ring-brand outline-none resize-none min-h-24" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">URL Photo de profil</label>
                                        <Input type="url" value={editForm.avatar} onChange={(e) => setEditForm({...editForm, avatar: e.target.value})} className="rounded-xl" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">URL Bannière</label>
                                        <Input type="url" value={editForm.banner} onChange={(e) => setEditForm({...editForm, banner: e.target.value})} className="rounded-xl" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Localisation</label>
                                            <Input type="text" value={editForm.location} onChange={(e) => setEditForm({...editForm, location: e.target.value})} className="rounded-xl" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Site Web</label>
                                            <Input type="url" value={editForm.website} onChange={(e) => setEditForm({...editForm, website: e.target.value})} className="rounded-xl" />
                                        </div>
                                    </div>
                                </form>
                            </div>
                            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                                <Button type="button" variant="secondary" onClick={() => setIsEditModalOpen(false)} className="rounded-xl h-11 px-5">Annuler</Button>
                                <Button form="edit-profile-form" type="submit" disabled={isSubmitting} className="rounded-xl h-11 px-5">
                                    {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Enregistrer'}
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}
