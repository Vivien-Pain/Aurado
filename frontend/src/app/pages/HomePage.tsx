import { useState } from 'react';
import PostList from '../components/feed/PostList';
import CreatePostForm from '../components/feed/CreatePostForm';
import { LayoutGrid, User, Plus } from 'lucide-react';

export function HomePage() {
    const [refreshKey, setRefreshKey] = useState(0);
    const [isPosting, setIsPosting] = useState(false);

    const handlePostCreated = () => {
        setRefreshKey(prev => prev + 1);
        window.scrollTo({top: 0, behavior: 'smooth'});
    };

    return (
        <div className="min-h-screen bg-white pb-24 font-sans">
            {/* Header */}
            <header className="px-6 pt-10 pb-4 flex justify-between items-end border-b border-gray-100 mx-4">
                <div>
                    <p className="text-gray-400 text-sm">Bienvenue</p>
                    <h1 className="text-4xl font-serif font-bold text-gray-800 tracking-tight">Aurado</h1>
                </div>
                <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border border-gray-100 shadow-sm">
                    <img src="https://via.placeholder.com/40" alt="Profile" className="w-full h-full object-cover"/>
                </div>
            </header>

            <main className="px-4 pt-6 max-w-2xl mx-auto">
                <PostList refreshKey={refreshKey}/>
            </main>

            {isPosting && (
                <CreatePostForm
                    onPostCreated={handlePostCreated}
                    onClose={() => setIsPosting(false)}
                />
            )}

            <nav
                className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-100 px-10 py-4 flex justify-between items-center rounded-t-[40px] shadow-[0_-5px_20px_rgba(0,0,0,0.05)] z-40">
                <div className="flex flex-col items-center gap-1 text-[#82a098]">
                    <div className="bg-[#f0f4f3] p-2 rounded-xl">
                        <LayoutGrid size={24}/>
                    </div>
                    <span className="text-[10px] font-medium">Fil</span>
                </div>
                <button
                    onClick={() => setIsPosting(true)}
                    className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 bg-[#d4a391] text-white rounded-full flex items-center justify-center shadow-lg shadow-[#d4a391]/40 border-4 border-white active:scale-95 transition-transform"
                >
                    <Plus size={32}/>
                </button>

                <div className="flex flex-col items-center gap-1 text-gray-300">
                    <div className="p-2">
                        <User size={24}/>
                    </div>
                    <span className="text-[10px] font-medium">Profil</span>
                </div>
            </nav>
        </div>
    );
}