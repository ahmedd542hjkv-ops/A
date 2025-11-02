import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useStory } from '../context/StoryContext';
import { generateImage } from '../services/geminiService';
import { StoryGenerationStatus } from '../types';
import type { Story, StoryPage } from '../types';
import Page from './Page';
import AudioPlayer from './AudioPlayer';

const StoryViewer: React.FC = () => {
  const { storyId } = useParams<{ storyId: string }>();
  const navigate = useNavigate();
  const { getStory, updateStory } = useStory();

  const [story, setStory] = useState<Story | null>(null);
  const [status, setStatus] = useState<StoryGenerationStatus>(StoryGenerationStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [currentImageGenerating, setCurrentImageGenerating] = useState<number | null>(null);
  
  // Audio Player State
  const [isReading, setIsReading] = useState(false);
  const [currentSpeech, setCurrentSpeech] = useState<SpeechSynthesisUtterance | null>(null);
  const [readProgress, setReadProgress] = useState(0);
  const [availableVoices, setAvailableVoices] = useState<{ male?: SpeechSynthesisVoice, female?: SpeechSynthesisVoice }>({});
  const [selectedGender, setSelectedGender] = useState<'male' | 'female'>('female');
  
  const readIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!storyId) {
      navigate('/');
      return;
    }
    const foundStory = getStory(storyId);
    if (foundStory) {
      setStory(foundStory);
    } else {
      // Could show a "Story not found" message before redirecting
      navigate('/');
    }
  }, [storyId, getStory, navigate]);

  const generateAllImages = useCallback(async () => {
    if (!story || status === StoryGenerationStatus.GENERATING_IMAGES) return;

    setStatus(StoryGenerationStatus.GENERATING_IMAGES);
    setError(null);

    const pagesToUpdate = story.pages.filter(p => !p.imageUrl);
    const updatedPages = [...story.pages];

    for (const page of pagesToUpdate) {
      try {
        setCurrentImageGenerating(page.pageNumber);
        const artStylePrompt = story.config.artStyle.prompt;
        const base64Image = await generateImage(page.imagePrompt, artStylePrompt);
        const imageUrl = `data:image/jpeg;base64,${base64Image}`;
        
        const pageIndex = updatedPages.findIndex(p => p.pageNumber === page.pageNumber);
        if (pageIndex !== -1) {
          updatedPages[pageIndex].imageUrl = imageUrl;
          
          // Update story state locally for immediate feedback
          setStory(prev => prev ? { ...prev, pages: [...updatedPages] } : null);
          
          // Persist change
          const newCoverImage = page.pageNumber === 1 ? imageUrl : undefined;
          if (storyId) {
            updateStory(storyId, updatedPages, newCoverImage);
          }
        }
      } catch (e: any) {
        console.error(`Failed to generate image for page ${page.pageNumber}`, e);
        setError(`حدث خطأ أثناء إنشاء الصورة للصفحة ${page.pageNumber}. قد تحتاج إلى المحاولة مرة أخرى.`);
        setStatus(StoryGenerationStatus.ERROR);
        setCurrentImageGenerating(null);
        return; 
      }
    }
    
    setCurrentImageGenerating(null);
    setStatus(StoryGenerationStatus.COMPLETED);
  }, [story, status, updateStory, storyId]);
  
  const handlePrint = () => {
    window.print();
  };
  
  // --- Audio Player Logic ---

  // Populate voices
  useEffect(() => {
    const getVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const arabicMale = voices.find(v => v.lang.startsWith('ar') && v.name.includes('Male'));
        const arabicFemale = voices.find(v => v.lang.startsWith('ar') && (v.name.includes('Female') || !v.name.includes('Male')));
        setAvailableVoices({ male: arabicMale, female: arabicFemale || voices.find(v => v.lang.startsWith('ar')) });
      }
    };
    
    getVoices();
    // Voices may load asynchronously
    window.speechSynthesis.onvoiceschanged = getVoices;
    
    const cleanup = () => {
        window.speechSynthesis.cancel();
        if(readIntervalRef.current) clearInterval(readIntervalRef.current);
    }

    // Cleanup speech on unmount
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      cleanup();
    };
  }, []);
  
  const stopReading = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsReading(false);
    setCurrentSpeech(null);
    setReadProgress(0);
    if(readIntervalRef.current) clearInterval(readIntervalRef.current);
  }, []);

  const startReading = useCallback(() => {
    if (!story) return;

    stopReading();
    
    const textToRead = story.pages.map(p => p.text).join(' \n\n ');
    const utterance = new SpeechSynthesisUtterance(textToRead);
    const selectedVoice = selectedGender === 'male' ? availableVoices.male : availableVoices.female;
    
    if(selectedVoice) {
        utterance.voice = selectedVoice;
    }
    utterance.lang = 'ar-SA';
    
    let startTime = 0;
    const totalDurationApproximation = textToRead.length * 70; // Rough estimate: 70ms per character
    
    utterance.onstart = () => {
      setIsReading(true);
      startTime = Date.now();
      readIntervalRef.current = window.setInterval(() => {
          const elapsedTime = Date.now() - startTime;
          setReadProgress(Math.min((elapsedTime / totalDurationApproximation) * 100, 100));
      }, 500);
    };

    utterance.onend = () => {
      stopReading();
    };
    
    utterance.onerror = (e) => {
        console.error("Speech synthesis error", e);
        setError("عذراً، حدث خطأ أثناء تشغيل الصوت.");
        stopReading();
    }
    
    setCurrentSpeech(utterance);
    window.speechSynthesis.speak(utterance);
    
  }, [story, stopReading, availableVoices, selectedGender]);

  const togglePlayPause = () => {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsReading(true);
    } else if(window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setIsReading(false);
    } else {
        startReading();
    }
  };

  if (!story) {
    return (
      <div className="text-center p-8">
        <p>جاري تحميل القصة...</p>
      </div>
    );
  }
  
  const hasGeneratedImages = story.pages.every(p => p.imageUrl);
  const showAudioPlayer = window.speechSynthesis.speaking || window.speechSynthesis.paused;

  return (
    <div className="space-y-8 pb-32">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 p-4 bg-gray-800/50 rounded-lg border border-gray-700 no-print">
        <div>
           <Link to="/" className="text-purple-400 hover:text-purple-300 mb-2 block">&larr; العودة للمكتبة</Link>
           <h1 className="text-3xl md:text-4xl font-bold">{story.title}</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
           {!showAudioPlayer && (
            <button onClick={startReading} className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                <span>قراءة القصة</span>
            </button>
           )}
           <button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v3a2 2 0 002 2h6a2 2 0 002-2v-3h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z" clipRule="evenodd" /></svg>
              <span>طباعة / حفظ PDF</span>
           </button>
        </div>
      </div>
      
       {showAudioPlayer && <AudioPlayer 
         isPlaying={isReading}
         progress={readProgress}
         availableVoices={availableVoices}
         selectedGender={selectedGender}
         onPlayPause={togglePlayPause}
         onStop={stopReading}
         onSelectGender={(g) => {
             setSelectedGender(g);
             // Restart reading with new voice if it was playing
             if (window.speechSynthesis.speaking || window.speechSynthesis.paused) {
                 startReading();
             }
         }}
       />}
      
      {/* Image Generation Controls */}
      {!hasGeneratedImages && status !== StoryGenerationStatus.GENERATING_IMAGES && (
        <div className="bg-yellow-900/50 border border-yellow-700 text-yellow-300 p-4 rounded-lg text-center no-print">
            <p className="font-bold mb-2">الصور ليست جاهزة بعد</p>
            <button
                onClick={generateAllImages}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                disabled={status === StoryGenerationStatus.GENERATING_IMAGES}
            >
                {status === StoryGenerationStatus.GENERATING_IMAGES ? 'جاري إنشاء الصور...' : 'أنشئ كل الصور'}
            </button>
        </div>
      )}

      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg no-print">
          <p className="font-bold">حدث خطأ</p>
          <p>{error}</p>
        </div>
      )}

      {/* Story Pages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 print:grid-cols-1 print:gap-0 print:space-y-4">
        <Page
          key="cover"
          page={{ pageNumber: 0, text: '', imagePrompt: '', imageUrl: story.coverImageUrl || story.pages[0]?.imageUrl }}
          isCover={true}
          title={story.title}
          authorName={story.config.authorName}
          authorLogo={story.config.authorLogo}
          isGenerating={currentImageGenerating === 1 && !story.pages[0]?.imageUrl}
        />
        {story.pages.map((page: StoryPage) => (
          <Page
            key={page.pageNumber}
            page={page}
            isCover={false}
            isGenerating={currentImageGenerating === page.pageNumber}
          />
        ))}
      </div>
    </div>
  );
};

export default StoryViewer;
