import { motion } from 'motion/react';
import { Loader2, Repeat } from 'lucide-react';
import { Button } from '../ui/button';

interface RetweetModalProps {
    comment: string;
    setComment: (content: string) => void;
    onSubmit: () => void;
    isSubmitting: boolean;
    onClose: () => void;
}

export function RetweetModal({ comment, setComment, onSubmit, isSubmitting, onClose }: RetweetModalProps) {
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4" onClick={onClose}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl flex flex-col">
                <header className="flex justify-between items-center mb-4">
                    <Button variant="ghost" onClick={onClose}>Annuler</Button>
                    <h3 className="font-bold text-lg flex items-center gap-2">
                        {/* Utilisation de la couleur personnalisée pour l'icône */}
                        <Repeat size={20} className="text-[#254d32]" /> Retweeter
                    </h3>
                    <div className="w-16"></div>
                </header>

                <div className="flex-1 overflow-y-auto mt-2">
                    {/* Focus du textarea avec le même vert */}
                    <textarea
                        className="w-full p-4 border rounded-2xl min-h-[120px] outline-none focus:ring-1 focus:ring-[#254d32] bg-gray-50 resize-none"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Ajouter un commentaire (optionnel)..."
                        autoFocus
                    />
                </div>

                <footer className="flex justify-end items-center mt-6 pt-4 border-t gap-3">
                    <Button variant="ghost" onClick={onClose} className="rounded-xl font-medium">
                        Annuler
                    </Button>
                    <Button variant="darkGreen" onClick={onSubmit} disabled={isSubmitting} className="px-8 rounded-xl font-bold">
                        {isSubmitting ? <Loader2 className="animate-spin" /> : "Retweeter"}
                    </Button>
                </footer>
            </motion.div>
        </div>
    );
}