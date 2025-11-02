// This is a new file: components/AudioPlayer.tsx
import React from 'react';

interface AudioPlayerProps {
  isPlaying: boolean;
  progress: number;
  availableVoices: { male?: SpeechSynthesisVoice; female?: SpeechSynthesisVoice };
  selectedGender: 'male' | 'female';
  onPlayPause: () => void;
  onStop: () => void;
  onSelectGender: (gender: 'male' | 'female') => void;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({
  isPlaying,
  progress,
  availableVoices,
  selectedGender,
  onPlayPause,
  onStop,
  onSelectGender,
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900/80 backdrop-blur-sm border-t border-gray-700 p-3 shadow-lg z-50 animate-fade-in no-print">
      <div className="container mx-auto flex items-center gap-4 text-white">
        {/* Play/Pause Button */}
        <button onClick={onPlayPause} className="p-2 rounded-full hover:bg-purple-600 transition-colors">
          {isPlaying ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v4a1 1 0 11-2 0V8z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
            </svg>
          )}
        </button>

        {/* Progress Bar */}
        <div className="flex-grow">
            <div className="w-full bg-gray-700 rounded-full h-1.5">
                <div className="bg-purple-500 h-1.5 rounded-full" style={{ width: `${progress}%` }}></div>
            </div>
        </div>
        
        {/* Voice Selection */}
        <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">الصوت:</span>
             <button 
                onClick={() => onSelectGender('female')}
                disabled={!availableVoices.female}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${selectedGender === 'female' ? 'bg-purple-600 text-white' : 'bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'}`}
             >
                امرأة
             </button>
             <button 
                onClick={() => onSelectGender('male')}
                disabled={!availableVoices.male}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${selectedGender === 'male' ? 'bg-purple-600 text-white' : 'bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'}`}
             >
                رجل
            </button>
        </div>


        {/* Close Button */}
        <button onClick={onStop} className="p-2 rounded-full hover:bg-red-600 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default AudioPlayer;
