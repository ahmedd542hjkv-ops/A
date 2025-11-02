import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStory } from '../context/StoryContext';
import { generateStoryTextAndPrompts } from '../services/geminiService';
import { ART_STYLES } from '../constants';
import StyleCard from './StyleCard';
import Tooltip from './Tooltip';
import type { StoryConfig, Character, Story } from '../types';

// Declare Tesseract and other window libraries
declare const Tesseract: any;
declare const pdfjsLib: any;
declare const mammoth: any;

const CreationForm: React.FC = () => {
  const navigate = useNavigate();
  const { addStory } = useStory();

  // State for form fields
  const [prompt, setPrompt] = useState('');
  const [pages, setPages] = useState(6);
  const [useTashkeel, setUseTashkeel] = useState(true);
  const [useSaj, setUseSaj] = useState(false);
  const [selectedArtStyleId, setSelectedArtStyleId] = useState(ART_STYLES[0].id);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [autoModifyText, setAutoModifyText] = useState(true);
  const [authorName, setAuthorName] = useState('');
  const [authorLogo, setAuthorLogo] = useState<string | undefined>();
  
  // State for UI
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // State for prompt file upload
  const [promptFileStatus, setPromptFileStatus] = useState<string | null>(null);
  const [promptImagePreview, setPromptImagePreview] = useState<string | null>(null);


  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = (error) => reject(error);
    });
    
  const handlePromptFileUpload = useCallback(async (file: File | null) => {
    if (!file) return;

    setPromptFileStatus('جاري معالجة الملف...');
    setPromptImagePreview(null);
    setError(null);

    try {
      // Image OCR
      if (file.type.startsWith('image/')) {
        setPromptFileStatus('جاري قراءة النص من الصورة...');
        const reader = new FileReader();
        reader.onload = (e) => setPromptImagePreview(e.target?.result as string);
        reader.readAsDataURL(file);

        const worker = await Tesseract.createWorker('ara');
        const { data: { text } } = await worker.recognize(file);
        await worker.terminate();
        setPrompt(text);
        setPromptFileStatus('تم استخراج النص من الصورة بنجاح!');
      } 
      // PDF
      else if (file.type === 'application/pdf') {
        setPromptFileStatus('جاري استخراج النص من PDF...');
        const reader = new FileReader();
        reader.onload = async (e) => {
          const typedarray = new Uint8Array(e.target?.result as ArrayBuffer);
          const pdf = await pdfjsLib.getDocument(typedarray).promise;
          let fullText = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            fullText += textContent.items.map((item: any) => item.str).join(' ');
          }
          setPrompt(fullText);
          setPromptFileStatus('تم استخراج النص بنجاح!');
        };
        reader.readAsArrayBuffer(file);
      }
      // DOCX
      else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
         setPromptFileStatus('جاري استخراج النص من DOCX...');
         const arrayBuffer = await file.arrayBuffer();
         const result = await mammoth.extractRawText({ arrayBuffer });
         setPrompt(result.value);
         setPromptFileStatus('تم استخراج النص بنجاح!');
      }
      // TXT
      else if (file.type === 'text/plain') {
        setPromptFileStatus('جاري قراءة الملف النصي...');
        const text = await file.text();
        setPrompt(text);
        setPromptFileStatus('تم استخراج النص بنجاح!');
      } else {
        throw new Error('نوع الملف غير مدعوم. يرجى رفع صورة، PDF، DOCX، أو ملف نصي.');
      }
    } catch (e: any) {
        console.error("File processing error:", e);
        setError(e.message || 'فشل في معالجة الملف.');
        setPromptFileStatus(null);
    }
  }, []);

  const handleCharacterImageChange = async (index: number, file: File | null) => {
    if (!file) return;
    const base64Image = await fileToBase64(file);
    const newCharacters = [...characters];
    newCharacters[index].image = base64Image;
    setCharacters(newCharacters);
  };
  
  const handleAuthorLogoChange = async (file: File | null) => {
    if (!file) {
      setAuthorLogo(undefined);
      return;
    };
    const base64Image = await fileToBase64(file);
    setAuthorLogo(base64Image);
  }

  const addCharacter = () => {
    setCharacters([...characters, { name: '', description: '' }]);
  };

  const updateCharacter = (index: number, field: keyof Character, value: string) => {
    const newCharacters = [...characters];
    newCharacters[index] = { ...newCharacters[index], [field]: value };
    setCharacters(newCharacters);
  };

  const removeCharacter = (index: number) => {
    setCharacters(characters.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const selectedArtStyle = ART_STYLES.find(style => style.id === selectedArtStyleId);
    if (!selectedArtStyle) {
      setError("Please select an art style.");
      setIsLoading(false);
      return;
    }

    if (!prompt.trim() && characters.length === 0) {
        setError("Please provide a story idea or at least one character.");
        setIsLoading(false);
        return;
    }

    const config: StoryConfig = {
      prompt,
      pages,
      useTashkeel,
      useSaj,
      artStyle: selectedArtStyle,
      characters,
      autoModifyText,
      authorName,
      authorLogo,
    };

    try {
      const { title, pages: storyPages } = await generateStoryTextAndPrompts(config);
      
      const newStory: Story = {
        id: Date.now().toString(),
        title,
        config,
        pages: storyPages.map(p => ({ ...p, imageUrl: null })),
        coverImageUrl: null,
        createdAt: new Date().toISOString(),
      };

      addStory(newStory);
      navigate(`/story/${newStory.id}`);

    } catch (e: any) {
      console.error(e);
      setError(e.message || "An unexpected error occurred while generating the story.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-12">
      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg">
          <p className="font-bold">حدث خطأ</p>
          <p>{error}</p>
        </div>
      )}

      {/* Section 1: Story Idea */}
       <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700">
        <h2 className="text-2xl font-bold text-white mb-4">1. الفكرة الرئيسية للقصة</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div>
              <label htmlFor="prompt-textarea" className="block text-sm font-medium text-gray-400 mb-2">
                فكرة القصة (أو اتركها فارغة للاعتماد على النص المرفوع)
              </label>
              <textarea
                id="prompt-textarea"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="اكتب فكرتك هنا..."
                className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition h-48"
                required={characters.length === 0}
              />
            </div>
            <div>
                 <label htmlFor="prompt-file" className="block text-sm font-medium text-gray-400 mb-2">
                    أو ارفع ملفًا بالقصة
                 </label>
                 <input
                    type="file"
                    id="prompt-file"
                    accept="image/*, .pdf, .docx, .txt"
                    onChange={(e) => handlePromptFileUpload(e.target.files ? e.target.files[0] : null)}
                    className="hidden"
                 />
                 <label htmlFor="prompt-file" className="cursor-pointer w-full h-48 bg-gray-900 rounded-lg border-2 border-dashed border-gray-600 flex flex-col items-center justify-center text-gray-500 hover:bg-gray-800 hover:border-purple-500 transition-colors relative overflow-hidden">
                    {promptImagePreview ? (
                        <img src={promptImagePreview} alt="Preview" className="h-full w-full object-cover absolute inset-0" />
                    ) : promptFileStatus && promptFileStatus.includes('جاري') ? (
                         <>
                            <svg className="animate-spin h-8 w-8 text-purple-400 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            <p className="text-sm">{promptFileStatus}</p>
                         </>
                    ) : (
                         <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-4-4V6a4 4 0 014-4h10a4 4 0 014 4v6a4 4 0 01-4 4H7z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-3-3l-1 1m6 0l1 1" /></svg>
                            <p className="text-center text-sm">ارفع صورة أو ملف<br/>(.txt, .pdf, .docx)</p>
                         </>
                    )}
                 </label>
                 {promptFileStatus && !promptFileStatus.includes('جاري') && (
                    <p className="text-green-400 text-sm mt-2 text-center">{promptFileStatus}</p>
                 )}
            </div>
        </div>
        <div className="mt-4 flex items-center">
            <input
                type="checkbox"
                id="autoModifyText"
                checked={autoModifyText}
                onChange={(e) => setAutoModifyText(e.target.checked)}
                className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
            />
            <label htmlFor="autoModifyText" className="mr-2 text-gray-300">
                السماح للذكاء الاصطناعي بتحسين وتوسيع الفكرة
            </label>
            <Tooltip text="عند تفعيل هذا الخيار، سيقوم الذكاء الاصطناعي بإضافة تفاصيل وإبداع على فكرتك الأساسية. إذا ألغيت تفعيله، سيلتزم تمامًا بالنص الذي أدخلته." />
        </div>
      </div>

      {/* Section 2: Characters */}
      <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700">
        <h2 className="text-2xl font-bold text-white mb-4">2. أبطال القصة (اختياري)</h2>
        <p className="text-gray-400 mb-4">أضف شخصياتك الرئيسية. يمكنك وصفها أو حتى رفع صورة لها لضمان ظهورها بشكل متناسق في القصة والصور.</p>
        <div className="space-y-4">
          {characters.map((char, index) => (
            <div key={index} className="bg-gray-800 p-4 rounded-lg border border-gray-600 flex flex-col md:flex-row gap-4 animate-fade-in">
              <div className="flex-grow space-y-3">
                <input
                  type="text"
                  placeholder="اسم الشخصية"
                  value={char.name}
                  onChange={(e) => updateCharacter(index, 'name', e.target.value)}
                  className="w-full p-2 bg-gray-900 border border-gray-600 rounded-md focus:ring-purple-500"
                />
                <textarea
                  placeholder="صف شكل الشخصية وملابسها ومميزاتها (مثال: فتى صغير بشعر أحمر مجعد يرتدي نظارات دائرية كبيرة وقميص أصفر)"
                  value={char.description}
                  onChange={(e) => updateCharacter(index, 'description', e.target.value)}
                  className="w-full p-2 bg-gray-900 border border-gray-600 rounded-md h-24"
                />
              </div>
              <div className="flex-shrink-0 md:w-48 text-center">
                 <label className="block text-sm font-medium text-gray-300 mb-2">صورة الشخصية (اختياري)</label>
                 <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleCharacterImageChange(index, e.target.files ? e.target.files[0] : null)}
                    className="hidden"
                    id={`char-img-${index}`}
                />
                <label htmlFor={`char-img-${index}`} className="cursor-pointer">
                    <div className="w-full h-32 bg-gray-900 rounded-md border-2 border-dashed border-gray-600 flex items-center justify-center text-gray-500 hover:bg-gray-700 hover:border-purple-500 relative overflow-hidden">
                        {char.image ? <img src={`data:image/jpeg;base64,${char.image}`} alt="Character preview" className="h-full w-full object-cover absolute inset-0" /> : <span className="text-sm">انقر للإضافة</span>}
                    </div>
                </label>
              </div>
              <button type="button" onClick={() => removeCharacter(index)} className="self-center flex-shrink-0 bg-red-600 hover:bg-red-700 text-white font-bold p-2 rounded-full h-8 w-8 flex items-center justify-center">
                &times;
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addCharacter} className="mt-4 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
          + إضافة شخصية
        </button>
      </div>

      {/* Section 3: Story Details */}
      <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700">
        <h2 className="text-2xl font-bold text-white mb-4">3. تفاصيل القصة</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <label htmlFor="pages" className="block text-sm font-medium text-gray-300 mb-2">عدد الصفحات ({pages})</label>
                <input
                    type="range"
                    id="pages"
                    min="2"
                    max="10"
                    value={pages}
                    onChange={(e) => setPages(Number(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                />
            </div>
            <div className="space-y-3">
                <div className="flex items-center">
                    <input type="checkbox" id="useTashkeel" checked={useTashkeel} onChange={(e) => setUseTashkeel(e.target.checked)} className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"/>
                    <label htmlFor="useTashkeel" className="mr-2 text-gray-300">استخدام التشكيل الكامل (حركات)</label>
                </div>
                <div className="flex items-center">
                    <input type="checkbox" id="useSaj" checked={useSaj} onChange={(e) => setUseSaj(e.target.checked)} className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"/>
                    <label htmlFor="useSaj" className="mr-2 text-gray-300">استخدام السجع (نثر مقفى)</label>
                </div>
            </div>
        </div>
      </div>

       {/* Section 4: Art Style */}
      <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700">
        <h2 className="text-2xl font-bold text-white mb-4">4. النمط الفني للصور</h2>
        <div className="flex flex-wrap gap-3">
          {ART_STYLES.map((style) => (
            <StyleCard
              key={style.id}
              style={style}
              isSelected={selectedArtStyleId === style.id}
              onSelect={() => setSelectedArtStyleId(style.id)}
            />
          ))}
        </div>
      </div>
      
       {/* Section 5: Author Info (optional) */}
      <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700">
        <h2 className="text-2xl font-bold text-white mb-4">5. معلومات المؤلف (اختياري)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <input
                type="text"
                placeholder="اسم المؤلف"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full p-2 bg-gray-900 border border-gray-600 rounded-md focus:ring-purple-500"
            />
            <div className="text-center">
                <label className="block text-sm font-medium text-gray-300 mb-2">شعار المؤلف</label>
                <input
                    type="file"
                    accept="image/png, image/jpeg"
                    onChange={(e) => handleAuthorLogoChange(e.target.files ? e.target.files[0] : null)}
                    className="hidden"
                    id="author-logo"
                />
                <label htmlFor="author-logo" className="cursor-pointer">
                    <div className="w-full h-24 bg-gray-900 rounded-md border-2 border-dashed border-gray-600 flex items-center justify-center text-gray-500 hover:bg-gray-700 hover:border-purple-500 relative overflow-hidden">
                        {authorLogo ? <img src={`data:image/jpeg;base64,${authorLogo}`} alt="Author logo preview" className="h-full w-full object-contain p-2 absolute inset-0" /> : "انقر للإضافة"}
                    </div>
                </label>
            </div>
        </div>
      </div>


      {/* Submit Button */}
      <div className="text-center pt-4">
        <button
          type="submit"
          disabled={isLoading}
          className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-4 px-12 rounded-lg text-xl transition-all duration-300 transform hover:scale-105"
        >
          {isLoading ? 'جاري كتابة القصة...' : 'ابدأ الإبداع!'}
        </button>
      </div>
    </form>
  );
};

export default CreationForm;