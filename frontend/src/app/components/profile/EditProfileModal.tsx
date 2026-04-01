// app/components/profile/EditProfileModal.tsx
import { type FormEvent, type ChangeEvent } from 'react';
import { motion } from 'motion/react';
import { Loader2, X, Image as ImageIcon } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface EditProfileFormState {
    bio: string;
    location: string;
    website: string;
    avatarUrl: string;
    bannerUrl: string;
    followersOnlyReplies: boolean;
    isPrivate: boolean;
}

interface EditProfileModalProps {
    editForm: EditProfileFormState;
    setEditForm: (form: EditProfileFormState) => void;
    onAvatarChange: (file: File | null) => void;
    onBannerChange: (file: File | null) => void;
    avatarPreview: string;
    bannerPreview: string;
    isSubmitting: boolean;
    onSubmit: (e: FormEvent) => void;
    onClose: () => void;
}

export function EditProfileModal({ editForm, setEditForm, onAvatarChange, onBannerChange, avatarPreview, bannerPreview, isSubmitting, onSubmit, onClose }: EditProfileModalProps) {

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>, type: 'avatar' | 'banner') => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            type === 'avatar' ? onAvatarChange(file) : onBannerChange(file);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <h3 className="text-xl font-bold text-gray-900">Modifier le profil</h3>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full"><X size={20} /></Button>
                </div>
                <div className="overflow-y-auto p-6">
                    <form id="edit-profile-form" onSubmit={onSubmit} className="space-y-6">

                        <div className="flex flex-col gap-4">
                            <label className="block text-sm font-medium text-gray-700">Apparence (Fichiers)</label>

                            <div className="relative h-32 w-full bg-gray-100 rounded-xl overflow-hidden group">
                                {bannerPreview ? (
                                    <img src={bannerPreview} alt="Banner Preview" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="flex items-center justify-center w-full h-full bg-gradient-to-r from-gray-200 to-gray-300"></div>
                                )}
                                <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <label className="cursor-pointer text-white flex flex-col items-center gap-1">
                                        <ImageIcon size={24} />
                                        <span className="text-xs font-medium">Changer la bannière</span>
                                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, 'banner')} />
                                    </label>
                                </div>
                            </div>

                            <div className="relative h-20 w-20 rounded-full border-4 border-white bg-gray-100 shadow-md -mt-10 ml-4 overflow-hidden group">
                                {avatarPreview ? (
                                    <img src={avatarPreview} alt="Avatar Preview" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="flex items-center justify-center w-full h-full bg-gray-200 text-gray-400"><ImageIcon size={24} /></div>
                                )}
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <label className="cursor-pointer text-white">
                                        <ImageIcon size={20} />
                                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, 'avatar')} />
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-gray-100">
                            <label className="block text-sm font-medium text-gray-700">Alternative par URL</label>
                            <div>
                                <Input type="url" placeholder="URL Photo de profil (https://...)" value={editForm.avatarUrl} onChange={(e) => setEditForm({...editForm, avatarUrl: e.target.value})} className="rounded-xl text-sm" />
                            </div>
                            <div>
                                <Input type="url" placeholder="URL Bannière (https://...)" value={editForm.bannerUrl} onChange={(e) => setEditForm({...editForm, bannerUrl: e.target.value})} className="rounded-xl text-sm" />
                            </div>
                        </div>

                        <div className="pt-2 border-t border-gray-100">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                            <textarea value={editForm.bio} onChange={(e) => setEditForm({...editForm, bio: e.target.value})} className="w-full rounded-xl border-gray-200 border p-3 text-sm focus:border-brand focus:ring-1 focus:ring-brand outline-none resize-none min-h-24" />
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

                        <div className="pt-4 border-t border-gray-100 flex flex-col gap-3">
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="w-5 h-5 rounded text-brand border-gray-300 focus:ring-brand"
                                    checked={editForm.followersOnlyReplies}
                                    onChange={(e) => setEditForm({...editForm, followersOnlyReplies: e.target.checked})}
                                />
                                <span className="text-sm font-medium text-gray-700">Limiter les réponses à mes abonnés</span>
                            </label>

                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="w-5 h-5 rounded text-brand border-gray-300 focus:ring-brand"
                                    checked={editForm.isPrivate}
                                    onChange={(e) => setEditForm({...editForm, isPrivate: e.target.checked})}
                                />
                                <span className="text-sm font-medium text-gray-700">Compte privé (approbation requise pour les abonnés)</span>
                            </label>
                        </div>

                    </form>
                </div>
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <Button type="button" variant="ghost" onClick={onClose} className="rounded-xl h-11 px-5">Annuler</Button>

                    <Button form="edit-profile-form" type="submit" disabled={isSubmitting} className="rounded-xl h-11 px-5 bg-brand text-white hover:bg-brand/90 shadow-md">
                        {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Enregistrer'}
                    </Button>
                </div>
            </motion.div>
        </div>
    );
}