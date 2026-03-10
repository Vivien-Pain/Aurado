import { useState } from 'react';
import CreatePostForm from '../components/feed/CreatePostForm';
import PostList from '../components/feed/PostList';

export default function HomePage() {
    const [refreshKey, setRefreshKey] = useState(0);

    const handlePostCreated = () => {
        setRefreshKey(prev => prev + 1);
    };

    return (
        <div className="max-w-2xl mx-auto py-8 px-4">
            <h1 className="text-2xl font-bold mb-6">Fil d'actualité</h1>
            <CreatePostForm onPostCreated={handlePostCreated} />
            <hr className="my-6" />
            <PostList refreshKey={refreshKey} />
        </div>
    );
}