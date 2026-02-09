
import React, { useState } from 'react';
import { getStudyAdvice } from '../services/geminiService';

const AIAssistant: React.FC = () => {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const askAssistant = async () => {
    if (!query) return;
    setLoading(true);
    const advice = await getStudyAdvice([query]);
    setResponse(advice);
    setLoading(false);
  };

  return (
    <div className="max-w-3xl mx-auto h-[calc(100vh-12rem)] flex flex-col">
      <div className="bg-blue-600 p-8 rounded-t-3xl text-white">
        <h2 className="text-2xl font-bold">Board Prep Tutor</h2>
        <p className="opacity-80">Ask about surgical techniques, mnemonics, or board high-yields.</p>
      </div>
      
      <div className="flex-1 bg-white border-x border-slate-100 overflow-y-auto p-8 space-y-6">
        {response ? (
          <div className="animate-in fade-in duration-500">
             <div className="flex items-start gap-4 mb-8">
               <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0 font-bold">AI</div>
               <div className="prose prose-slate max-w-none">
                 <div className="bg-slate-50 p-6 rounded-2xl rounded-tl-none border border-slate-100 text-slate-700 leading-relaxed whitespace-pre-wrap">
                   {response}
                 </div>
               </div>
             </div>
             <button 
                onClick={() => { setResponse(null); setQuery(''); }}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                ← Ask something else
              </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
            <div className="w-20 h-20 bg-slate-50 text-slate-300 rounded-3xl flex items-center justify-center text-4xl">💡</div>
            <p className="text-slate-400 max-w-xs">Enter a clinical topic or board difficulty you're facing</p>
          </div>
        )}
        {loading && (
          <div className="flex items-start gap-4 animate-pulse">
            <div className="w-10 h-10 bg-slate-100 rounded-full shrink-0"></div>
            <div className="flex-1 bg-slate-100 h-24 rounded-2xl rounded-tl-none"></div>
          </div>
        )}
      </div>

      <div className="p-6 bg-slate-50 rounded-b-3xl border border-t-0 border-slate-100">
        <div className="relative flex gap-2">
          <input 
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && askAssistant()}
            placeholder="Ask me about management of small bowel obstruction..."
            className="flex-1 px-6 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
          <button 
            onClick={askAssistant}
            disabled={loading || !query}
            className="p-4 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 disabled:bg-blue-300 transition-all"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
