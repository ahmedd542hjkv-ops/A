import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Story } from '../types';
import { useStory } from '../context/StoryContext';

interface StoryCardProps {
  story: Story;
}

const StoryCard: React.FC<StoryCardProps> = ({ story }) => {
    const { deleteStory, renameStory } = useStory();
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (window.confirm(`هل أنت متأكد أنك تريد حذف قصة "${story.title}"؟`)) {
            deleteStory(story.id);
        }
        setIsMenuOpen(false);
    };

    const handleRename = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        const newTitle = prompt("أدخل العنوان الجديد للقصة:", story.title);
        if (newTitle && newTitle.trim() !== "") {
            renameStory(story.id, newTitle.trim());
        }
        setIsMenuOpen(false);
    };

    const toggleMenu = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setIsMenuOpen(prev => !prev);
    }

     useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

  return (
    <Link to={`/story/${story.id}`} className="group relative block aspect-[3/4] w-full bg-gray-800 rounded-lg overflow-hidden shadow-lg transition-transform transform hover:-translate-y-2 duration-300">
        {story.coverImageUrl ? (
            <img src={story.coverImageUrl} alt={story.title} className="w-full h-full object-cover"/>
        ) : (
            <div className="w-full h-full flex items-center justify-center animate-pulse bg-gray-700">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
        <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
            <h3 className="font-bold text-md leading-tight truncate group-hover:underline">{story.title}</h3>
        </div>
        <div ref={menuRef} className="absolute top-2 right-2">
            <button onClick={toggleMenu} className="p-1.5 bg-black/50 rounded-full hover:bg-black/75 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
            </button>
            {isMenuOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-gray-800 border border-gray-600 rounded-md shadow-lg z-10">
                    <a onClick={handleRename} className="block px-4 py-2 text-sm text-gray-200 hover:bg-purple-600 cursor-pointer">إعادة التسمية</a>
                    <a onClick={handleDelete} className="block px-4 py-2 text-sm text-red-400 hover:bg-red-600 hover:text-white cursor-pointer">حذف</a>
                </div>
            )}
        </div>
    </Link>
  );
};

export default StoryCard;