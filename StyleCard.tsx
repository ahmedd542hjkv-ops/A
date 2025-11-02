
import React from 'react';
import type { ArtStyle } from '../types';

interface StyleCardProps {
  style: ArtStyle;
  isSelected: boolean;
  onSelect: () => void;
}

const StyleCard: React.FC<StyleCardProps> = ({ style, isSelected, onSelect }) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`px-6 py-3 rounded-full font-semibold text-white text-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 ${
        isSelected 
          ? 'bg-purple-600 ring-2 ring-purple-400' 
          : 'bg-gray-700 hover:bg-gray-600'
      }`}
    >
      {style.name}
    </button>
  );
};

export default StyleCard;