import React from 'react';
import type { StoryPage } from '../types';

interface PageProps {
  page: StoryPage;
  isCover: boolean;
  title?: string;
  authorName?: string;
  authorLogo?: string;
  isGenerating?: boolean;
}

const Page: React.FC<PageProps> = ({ page, isCover, title, authorName, authorLogo, isGenerating }) => {
  return (
    <div className="page aspect-[4/3] bg-white text-black shadow-lg flex flex-col relative print:shadow-none print:break-after-page" id={`page-${page.pageNumber}`}>
      {/* Image Container */}
      <div className="w-full flex-grow bg-gray-200 flex items-center justify-center overflow-hidden h-3/5">
        {isGenerating ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 bg-gray-300">
            <svg className="animate-spin h-10 w-10 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>جاري إنشاء الصورة...</span>
          </div>
        ) : page.imageUrl ? (
          <img src={page.imageUrl} alt={page.imagePrompt} className="w-full h-full object-cover" />
        ) : (
          <div className="text-gray-400 p-4 text-center">لم يتم إنشاء الصورة بعد</div>
        )}
      </div>

      {/* Text Container */}
      <div className={`p-4 md:p-6 text-right font-tajawal text-xl md:text-2xl leading-relaxed flex-shrink-0 flex-grow h-2/5 flex flex-col justify-center ${isCover ? 'items-center text-center' : ''}`}>
        {isCover ? (
          <div>
            <h1 className="text-3xl md:text-5xl font-bold mb-4">{title}</h1>
            {authorName && <p className="text-lg md:text-xl">تأليف: {authorName}</p>}
            {authorLogo && <img src={`data:image/png;base64,${authorLogo}`} alt="Author Logo" className="mx-auto mt-4 max-h-16 object-contain" />}
          </div>
        ) : (
          <p dir="rtl">{page.text}</p>
        )}
      </div>

      {/* Page Number */}
      {!isCover && (
        <div className="absolute bottom-2 left-3 text-base text-gray-400">
          {page.pageNumber}
        </div>
      )}
    </div>
  );
};

export default Page;
