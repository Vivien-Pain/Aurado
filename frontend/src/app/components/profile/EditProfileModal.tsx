import { type FormEvent, useRef } from 'react';
import { motion } from 'motion/react';
import { Loader2, X, Upload } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface EditProfileFormState {
    bio: string;
    avatar: File | string | null;
    banner: File | string | null;
    location: string;
    website: string;
}

interface EditProfileModalProps {
    editForm: EditProfileFormState;
    setEditForm: (form: any) => void;
    isSubmitting: boolean;
    onSubmit: (e: FormEvent) => void;
    onClose: () => void;
}

export function EditProfileModal({ editForm, setEditForm, isSubmitting, onSubmit, onClose }: EditProfileModalProps) {
    const avatarRef = useRef<HTMLInputElement>(null);
    const bannerRef = useRef<HTMLInputElement>(null);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <h3 className="text-xl font-bold text-gray-900">Modifier le profil</h3>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full"><X size={20} /></Button>
                </div>
                <div className="overflow-y-auto p-6">
                    <form id="edit-profile-form" onSubmit={onSubmit} className="space-y-5">

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Avatar (URL ou Fichier)</label>
                            <div className="flex gap-2 items-center">
                                <Input type="text" placeholder="Lien de l'image" value={typeof editForm.avatar === 'string' ? editForm.avatar : ''} onChange={(e) => setEditForm({...editForm, avatar: e.target.value})} className="rounded-xl flex-1" />
                                <span className="text-sm text-gray-500">ou</span>
                                <input type="file" hidden ref={avatarRef} accept="image/*" onChange={(e) => setEditForm({...editForm, avatar: e.target.files?.[0]})} />
                                <Button type="button" variant="outline" className="rounded-xl whitespace-nowrap" onClick={() => avatarRef.current?.click()}><Upload size={16} className="mr-2"/> Parcourir</Button>
                            </div>
                            {editForm.avatar instanceof File && <span className="text-xs text-green-600 mt-1 block">Fichier sélectionné : {editForm.avatar.name}</span>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Bannière (URL ou Fichier)</label>
                            <div className="flex gap-2 items-center">
                                <Input type="text" placeholder="Lien de l'image" value={typeof editForm.banner === 'string' ? editForm.banner : ''} onChange={(e) => setEditForm({...editForm, banner: e.target.value})} className="rounded-xl flex-1" />
                                <span className="text-sm text-gray-500">ou</span>
                                <input type="file" hidden ref={bannerRef} accept="image/*" onChange={(e) => setEditForm({...editForm, banner: e.target.files?.[0]})} />
                                <Button type="button" variant="outline" className="rounded-xl whitespace-nowrap" onClick={() => bannerRef.current?.click()}><Upload size={16} className="mr-2"/> Parcourir</Button>
                            </div>
                            {editForm.banner instanceof File && <span className="text-xs text-green-600 mt-1 block">Fichier sélectionné : {editForm.banner.name}</span>}
                        </div>

                        <div>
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
                    </form>
                </div>
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <Button type="button" variant="ghost" onClick={onClose} className="rounded-xl h-11 px-5">Annuler</Button>
                    <Button form="edit-profile-form" type="submit" disabled={isSubmitting} className="rounded-xl h-11 px-5">
                        {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Enregistrer'}
                    </Button>
                </div>
            </motion.div>
        </div>
    );
}