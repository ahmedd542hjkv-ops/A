import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { StoryProvider } from './context/StoryContext';
import Header from './components/Header';
import CreationForm from './components/CreationForm';
import StoryViewer from './components/StoryViewer';
import HomePage from './components/HomePage';

function App() {
  return (
    <StoryProvider>
      <HashRouter>
        <div className="min-h-screen bg-gray-900 text-white font-tajawal flex flex-col">
          <Header />
          <main className="flex-grow container mx-auto p-4 md:p-8">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/create" element={<CreationForm />} />
              <Route path="/story/:storyId" element={<StoryViewer />} />
            </Routes>
          </main>
        </div>
        {/* FIX: Corrected closing tag for HashRouter */}
      </HashRouter>
    </StoryProvider>
  );
}

export default App;
