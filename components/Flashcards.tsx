
import React, { useState, useEffect } from 'react';
import { Flashcard } from '../types';
import { generateSurgicalFlashcards } from '../services/geminiService';

const TOPICS = [
  "Systemic Response to Injury and Metabolic Support", "Fluid and Electrolyte Management", 
  "Hemostasis, Surgical Bleeding, and Transfusion", "Shock", "Surgical Infections", 
  "Trauma and Acute Care Surgery", "Burns", "Wound Healing", "Oncology", "Transplantation", 
  "Patient Safety and Surgical Complications", "Physiologic Monitoring", "Minimally Invasive Surgery and Robotics", 
  "Molecular Biology and Genomic Medicine", "Skin and Subcutaneous Tissue", "Breast", "Head and Neck", 
  "Chest Wall, Lung, Mediastinum, and Pleura", "Congenital Heart Disease", "Acquired Heart Disease", 
  "Thoracic Aneurysms and Aortic Dissection", "Arterial Disease", "Venous and Lymphatic Disease", 
  "Esophagus and Diaphragmatic Hernia", "Stomach", "Bariatric Surgery", "Small Intestine", 
  "Colon, Rectum, and Anus", "The Appendix", "Liver", "Gallbladder and Biliary System", "Pancreas", "Spleen", 
  "Abdominal Wall and Retroperitoneum", "Inguinal Hernias", "Thyroid, Parathyroid, and Adrenal", 
  "Pediatric Surgery", "Urology", "Gynecology", "Neurosurgery", "Orthopaedic Surgery", "Hand and Wrist", 
  "Plastic and Reconstructive Surgery", "Surgical Considerations in the Elderly", "Enhanced Recovery After Surgery (ERAS)"
];

const Flashcards: React.FC = () => {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [viewMode, setViewMode] = useState<'topics' | 'session' | 'collection'>('topics');
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [savedCards, setSavedCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('surgeons_path_personal_cards');
    if (stored) {
      setSavedCards(JSON.parse(stored));
    }
  }, []);

  const saveToLocal = (updated: Flashcard[]) => {
    setSavedCards(updated);
    localStorage.setItem('surgeons_path_personal_cards', JSON.stringify(updated));
  };

  const toggleSaveCard = (card: Flashcard, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const isAlreadySaved = savedCards.some(c => c.id === card.id);
    if (isAlreadySaved) {
      saveToLocal(savedCards.filter(c => c.id !== card.id));
    } else {
      saveToLocal([card, ...savedCards]);
    }
  };

  const startSession = async (selectedTopic: string) => {
    setTopic(selectedTopic);
    setViewMode('session');
    setLoading(true);
    try {
      const newCards = await generateSurgicalFlashcards(selectedTopic);
      const initializedCards = newCards.map(c => ({
        ...c,
        interval: 0,
        easeFactor: 2.5,
        recallStrength: 0,
        nextReviewDate: new Date().toISOString()
      }));
      setCards(initializedCards);
      setCurrentIndex(0);
      setShowAnswer(false);
    } catch (e) {
      alert("Failed to generate cards. Please try again.");
      setViewMode('topics');
    } finally {
      setLoading(false);
    }
  };

  const startCollectionReview = () => {
    if (savedCards.length === 0) return;
    setTopic("Personal Collection");
    setCards(savedCards);
    setCurrentIndex(0);
    setShowAnswer(false);
    setViewMode('session');
  };

  const handleRecallRating = (quality: number) => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowAnswer(false);
    } else {
      alert(`Session complete! You reviewed ${cards.length} clinical cards.`);
      setViewMode('topics');
      setCards([]);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-96">
      <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="mt-6 text-slate-800 font-bold">Assembling 25 High-Yield Cards...</p>
      <p className="text-slate-400 text-sm mt-1">Focusing on board-standard {topic} guidelines.</p>
    </div>
  );

  if (viewMode === 'topics' || viewMode === 'collection') return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div className="text-left max-w-2xl">
          <h2 className="text-4xl font-black tracking-tight text-slate-900">Board Mastery Lab</h2>
          <p className="text-slate-500 mt-3 text-lg">Select a chapter from the ABSITE curriculum or review your personal bookmarks.</p>
        </div>
        <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          <button 
            onClick={() => setViewMode('topics')}
            className={`px-6 py-3 rounded-xl text-xs font-bold transition-all ${viewMode === 'topics' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Clinical Chapters
          </button>
          <button 
            onClick={() => setViewMode('collection')}
            className={`px-6 py-3 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${viewMode === 'collection' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Personal Vault ({savedCards.length})
          </button>
        </div>
      </div>

      {viewMode === 'topics' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {TOPICS.map((t, idx) => (
            <button 
              key={idx}
              onClick={() => startSession(t)}
              className="text-left p-6 bg-white border border-slate-100 rounded-[2rem] hover:border-blue-500 hover:shadow-xl hover:shadow-blue-900/5 transition-all group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <svg className="w-5 h-5 text-blue-100" fill="currentColor" viewBox="0 0 20 20"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1a1 1 0 112 0v1a1 1 0 11-2 0zM13.536 14.95a1 1 0 011.414 0l.707.707a1 1 0 01-1.414 1.414l-.707-.707a1 1 0 010-1.414zM16.121 17.243a1 1 0 01-1.414 0l-.707-.707a1 1 0 111.414-1.414l.707.707a1 1 0 010 1.414zM4.929 16.121a1 1 0 001.414 0l.707-.707a1 1 0 10-1.414-1.414l-.707.707a1 1 0 000 1.414z" /></svg>
              </div>
              <div className="flex items-center gap-4">
                <span className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center font-bold text-xs group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                  {idx + 1}
                </span>
                <span className="text-sm font-bold text-slate-700 group-hover:text-slate-900 leading-tight">{t}</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {savedCards.length > 0 ? (
            <>
              <div className="flex justify-center mb-8">
                <button 
                  onClick={startCollectionReview}
                  className="px-12 py-5 bg-blue-600 text-white rounded-2xl font-bold shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all flex items-center gap-3"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Review Saved Vault
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-20">
                {savedCards.map((card) => (
                  <div key={card.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between group">
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{card.category}</span>
                        <button onClick={() => toggleSaveCard(card)} className="text-rose-500 hover:scale-110 transition-transform">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>
                        </button>
                      </div>
                      <p className="font-bold text-slate-800 leading-relaxed mb-4">{card.question}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hidden group-hover:block animate-in fade-in duration-300">
                      <p className="text-xs text-slate-600 italic">{card.answer}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="p-24 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200 text-slate-400">
              <div className="text-5xl mb-4 opacity-20">🔖</div>
              <p className="font-bold text-lg">Your Vault is Empty.</p>
              <p className="text-sm mt-1 max-w-xs mx-auto">Bookmark complex board questions during a session to review them here later.</p>
              <button onClick={() => setViewMode('topics')} className="mt-8 text-blue-600 font-bold text-sm underline">Browse Chapters</button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-300">
      <div className="flex items-center justify-between">
        <div>
          <button onClick={() => setViewMode('topics')} className="text-xs font-bold text-blue-600 uppercase tracking-widest flex items-center gap-1 mb-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" strokeWidth="3"/></svg> Back to Library
          </button>
          <h2 className="text-xl font-bold text-slate-800">{topic}</h2>
        </div>
        <div className="text-right">
           <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Retrieval Progress</div>
           <div className="flex items-center gap-3">
              <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-500" style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}></div>
              </div>
              <span className="text-sm font-bold text-slate-700">{currentIndex + 1} / {cards.length}</span>
           </div>
        </div>
      </div>

      <div className="relative h-[520px] w-full group/card">
          <div 
            className={`w-full h-full cursor-pointer transition-all duration-700 relative preserve-3d ${showAnswer ? 'rotate-y-180' : ''}`}
            onClick={() => !showAnswer && setShowAnswer(true)}
          >
            {/* Front */}
            <div className="absolute inset-0 bg-white border-2 border-slate-100 rounded-[3rem] shadow-2xl p-12 flex flex-col items-center justify-center backface-hidden">
              <div className="absolute top-10 left-10 flex items-center gap-3">
                <span className="px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-sm">Board Scenario</span>
              </div>
              
              <button 
                onClick={(e) => toggleSaveCard(cards[currentIndex], e)}
                className={`absolute top-10 right-10 p-3 rounded-2xl transition-all shadow-sm ${
                  savedCards.some(c => c.id === cards[currentIndex].id)
                    ? 'bg-rose-50 text-rose-500'
                    : 'bg-slate-50 text-slate-300 hover:text-rose-400'
                }`}
              >
                <svg className="w-6 h-6" fill={savedCards.some(c => c.id === cards[currentIndex].id) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </button>

              <p className="text-2xl font-bold text-center leading-relaxed text-slate-800 max-w-lg">
                {cards[currentIndex].question}
              </p>
              
              <div className="mt-16 text-slate-300 flex flex-col items-center gap-3 animate-pulse">
                <span className="text-xs font-bold uppercase tracking-widest">Tap to flip rationale</span>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
            </div>

            {/* Back */}
            <div className="absolute inset-0 bg-slate-900 text-white border border-slate-800 rounded-[3rem] shadow-2xl p-12 flex flex-col rotate-y-180 backface-hidden">
              <div className="absolute top-10 right-10 flex items-center gap-3">
                 <button 
                    onClick={(e) => toggleSaveCard(cards[currentIndex], e)}
                    className={`p-3 rounded-2xl transition-all ${
                      savedCards.some(c => c.id === cards[currentIndex].id)
                        ? 'bg-rose-500/20 text-rose-500'
                        : 'bg-white/5 text-slate-500 hover:text-rose-400'
                    }`}
                  >
                    <svg className="w-6 h-6" fill={savedCards.some(c => c.id === cards[currentIndex].id) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                  </button>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center overflow-y-auto mt-8">
                <div className="w-full max-w-xl">
                  <p className="text-xl font-medium leading-relaxed text-slate-200 text-center">
                    {cards[currentIndex].answer}
                  </p>
                </div>
              </div>
              
              <div className="mt-8 pt-8 border-t border-white/10">
                <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6">Retrieval Confidence</p>
                <div className="grid grid-cols-4 gap-4">
                  {[
                    { label: 'Again', icon: '🔄', q: 0, color: 'hover:bg-rose-500 text-white' },
                    { label: 'Hard', icon: '😰', q: 2, color: 'hover:bg-amber-500 text-white' },
                    { label: 'Good', icon: '✅', q: 4, color: 'hover:bg-emerald-500 text-white' },
                    { label: 'Easy', icon: '🔥', q: 5, color: 'hover:bg-blue-500 text-white' }
                  ].map((btn) => (
                    <button 
                      key={btn.label}
                      onClick={(e) => {e.stopPropagation(); handleRecallRating(btn.q)}} 
                      className={`flex flex-col items-center gap-2 p-5 rounded-[1.5rem] bg-white/5 transition-all group/btn ${btn.color}`}
                    >
                      <span className="text-3xl transition-transform group-hover/btn:scale-110">{btn.icon}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider">{btn.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}} />
    </div>
  );
};

export default Flashcards;
