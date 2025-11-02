import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import type { Story } from '../types';

interface StoryContextType {
  stories: Story[];
  addStory: (story: Story) => void;
  getStory: (id: string) => Story | undefined;
  updateStory: (id: string, updatedPages: Story['pages'], newCover?: string | null) => void;
  deleteStory: (id: string) => void;
  renameStory: (id: string, newTitle: string) => void;
  loading: boolean;
}

const StoryContext = createContext<StoryContextType | undefined>(undefined);

const STORY_STORAGE_KEY = 'ai_story_library';

export const StoryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const storedStories = window.localStorage.getItem(STORY_STORAGE_KEY);
      if (storedStories) {
        setStories(JSON.parse(storedStories));
      }
    } catch (error) {
      console.error("Failed to load stories from localStorage", error);
    } finally {
        setLoading(false);
    }
  }, []);

  useEffect(() => {
    if(!loading) {
        try {
            window.localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(stories));
        } catch (error) {
            console.error("Failed to save stories to localStorage", error);
        }
    }
  }, [stories, loading]);

  const addStory = (story: Story) => {
    setStories(prev => [story, ...prev]);
  };

  const getStory = (id: string) => {
    return stories.find(s => s.id === id);
  };

  const updateStory = (id: string, updatedPages: Story['pages'], newCover?: string | null) => {
    setStories(prev => prev.map(s => {
      if (s.id === id) {
        const updatedStory = { ...s, pages: updatedPages };
        if (newCover !== undefined) {
          updatedStory.coverImageUrl = newCover;
        }
        return updatedStory;
      }
      return s;
    }));
  };

  const deleteStory = (id: string) => {
    setStories(prev => prev.filter(s => s.id !== id));
  };

  const renameStory = (id: string, newTitle: string) => {
     setStories(prev => prev.map(s => s.id === id ? { ...s, title: newTitle } : s));
  }

  return (
    <StoryContext.Provider value={{ stories, addStory, getStory, updateStory, deleteStory, renameStory, loading }}>
      {children}
    </StoryContext.Provider>
  );
};

export const useStory = () => {
  const context = useContext(StoryContext);
  if (context === undefined) {
    throw new Error('useStory must be used within a StoryProvider');
  }
  return context;
};