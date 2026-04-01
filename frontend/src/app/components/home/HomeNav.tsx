// app/components/home/HomeNav.tsx
import { Button } from '../ui/button';
import { LayoutGrid, User as UserIcon, Plus } from 'lucide-react';
import { motion } from 'motion/react';

const ANIM_Y_NAV = 100;
const ANIM_SPRING_STIFF = 300;
const ANIM_SPRING_DAMP = 15;

interface HomeNavProps {
    isPosting: boolean;
    setIsPosting: (v: boolean) => void;
    onGoToProfile: () => void;
    isReadOnly?: boolean;
}

export function HomeNav({ isPosting, setIsPosting, onGoToProfile, isReadOnly = false }: HomeNavProps) {
    return (
        <motion.nav initial={{ opacity: 0, y: ANIM_Y_NAV }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 20, delay: 0.2 }} className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-100 px-10 py-4 flex justify-between items-center rounded-t-3xl shadow-2xl z-40">
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex flex-col items-center gap-1 text-brand hover:opacity-80 transition-opacity bg-transparent border-none p-2 cursor-pointer" title="Retour au fil" aria-label="Aller au fil">
                <LayoutGrid className="bg-brand-light p-2 rounded-xl w-12 h-12" size={40} />
                <span className="text-xs font-medium">Fil</span>
            </button>

            {!isReadOnly && (
                <Button size="icon" className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full shadow-lg border-4 border-white" aria-label="Créer un nouveau post" onClick={() => setIsPosting(true)}>
                    <motion.div className="flex items-center justify-center w-full h-full" animate={{ rotate: isPosting ? 45 : 0 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: 'spring', stiffness: ANIM_SPRING_STIFF, damping: ANIM_SPRING_DAMP }}>
                        <Plus size={32} />
                    </motion.div>
                </Button>
            )}

            <button onClick={onGoToProfile} className="flex flex-col items-center gap-1 text-gray-300 hover:text-brand transition-colors bg-transparent border-none p-2 cursor-pointer" title="Aller au profil" aria-label="Aller à mon profil">
                <UserIcon className="p-2" size={50} />
                <span className="text-xs font-medium">Profil</span>
            </button>
        </motion.nav>
    );
}