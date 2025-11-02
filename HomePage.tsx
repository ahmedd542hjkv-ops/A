import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useStory } from '../context/StoryContext';
import StoryCard from './StoryCard';

const HomePage: React.FC = () => {
    const { stories, loading } = useStory();
    const [searchTerm, setSearchTerm] = useState('');

    const filteredStories = useMemo(() => {
        return stories.filter(story => 
            story.title.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [stories, searchTerm]);

    return (
        <div className="space-y-8">
            <div className="text-center border-b border-gray-700 pb-8">
                 <h1 className="text-5xl font-bold bg-gradient-to-r from-red-400 via-purple-400 to-pink-500 text-transparent bg-clip-text">استوديو القصص</h1>
                 <p className="text-xl text-gray-400 mt-2">حوّل أفكارك إلى قصص مصورة رائعة</p>
            </div>
            
            <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700">
                <h2 className="text-3xl font-bold text-white mb-4">مكتبة قصصك</h2>
                <Link to="/create" className="w-full flex items-center justify-center bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 px-4 rounded-lg text-xl transition-all duration-300 transform hover:scale-105 mb-6">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                    أنشئ قصة جديدة
                </Link>

                <div className="relative mb-6">
                    <input 
                        type="text"
                        placeholder="ابحث في قصصك..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full p-3 pl-10 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"
                    />
                     <svg className="w-5 h-5 text-gray-400 absolute top-1/2 right-3 -translate-y-1/2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                </div>
                
                {loading ? (
                     <p className="text-center text-gray-400">جاري تحميل المكتبة...</p>
                ) : filteredStories.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                        {filteredStories.map(story => (
                            <StoryCard key={story.id} story={story} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 border-2 border-gray-700 border-dashed rounded-lg">
                        <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
                        <h3 className="mt-2 text-xl font-medium text-white">مكتبتك فارغة</h3>
                        <p className="mt-1 text-sm text-gray-500">ليس لديك أي قصص محفوظة بعد.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default HomePage;