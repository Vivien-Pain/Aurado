import { motion } from 'motion/react';
import { Clock, Edit2, ShieldBan, LogOut, Eye } from 'lucide-react';

const MODAL_Y = -10;

interface SettingsMenuProps {
    autoRefresh: boolean;
    onToggleRefresh: () => void;
    onLogout: () => void;
    onClose: () => void;
    onOpenEdit: () => void;
    onOpenBlocked: () => void;
    isReadOnly: boolean;
    onToggleReadOnly: () => void;
}

export function SettingsMenu({ autoRefresh, onToggleRefresh, onLogout, onClose, onOpenEdit, onOpenBlocked, isReadOnly, onToggleReadOnly }: SettingsMenuProps) {
    return (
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

            <button onClick={onToggleReadOnly} className="w-full flex items-center justify-between px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left">
                <div className="flex items-center gap-3">
                    <Eye size={18} className={isReadOnly ? 'text-amber-500' : 'text-gray-500'} />
                    <span className="font-medium">Mode lecture seule</span>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full transition-colors ${isReadOnly ? 'bg-amber-100 text-amber-600' : 'bg-gray-100 text-gray-500'}`}>
                    {isReadOnly ? 'ON' : 'OFF'}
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
}