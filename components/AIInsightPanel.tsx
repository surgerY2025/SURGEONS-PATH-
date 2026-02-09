
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";

interface AIInsightPanelProps {
  isOpen: boolean;
  onClose: () => void;
  initialContext: { question: string; explanation: string } | null;
}

const AIInsightPanel: React.FC<AIInsightPanelProps> = ({ isOpen, onClose, initialContext }) => {
  const [messages, setMessages] = useState<{ role: 'ai' | 'user'; text: string }[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialContext && isOpen) {
      handleContextQuery(initialContext);
    }
  }, [initialContext, isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleContextQuery = async (ctx: { question: string; explanation: string }) => {
    // Create new GoogleGenAI instance before making API call to ensure latest key
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    setIsLoading(true);
    setMessages([]); // Reset for new context

    const prompt = `As a senior surgical board examiner, explain this clinical scenario in more detail for a resident. 
    Question: ${ctx.question}
    Initial Explanation: ${ctx.explanation}
    
    Provide:
    1. A deep dive into the physiological/anatomical "Why".
    2. High-yield associations for this topic.
    3. Potential "distractor" pitfalls to avoid on the ABSITE/Boards.`;

    try {
      const result = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: prompt,
        config: { thinkingConfig: { thinkingBudget: 2000 } }
      });
      // result.text is a property
      setMessages([{ role: 'ai', text: result.text || "I'm sorry, I couldn't analyze this case." }]);
    } catch (e) {
      setMessages([{ role: 'ai', text: "Error connecting to clinical database. Please check your connection." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;
    
    const userMsg = inputValue;
    setInputValue('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    // Create new GoogleGenAI instance before making API call to ensure latest key
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [...messages.map(m => m.text), userMsg].join('\n'),
      });
      // result.text is a property
      setMessages(prev => [...prev, { role: 'ai', text: result.text || "I'm here to help with surgical theory." }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'ai', text: "System error during inference." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className={`fixed top-0 right-0 h-full w-96 bg-white border-l border-slate-200 shadow-2xl transition-transform duration-300 z-50 flex flex-col ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
        <div>
          <h3 className="font-bold text-lg flex items-center gap-2">
            <span className="text-blue-400">✧</span> Clinical Insight
          </h3>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Powered by Gemini 3</p>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
        {messages.length === 0 && !isLoading && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
            <div className="w-16 h-16 bg-slate-200 rounded-3xl mb-4 flex items-center justify-center text-3xl">🩺</div>
            <p className="text-sm font-medium">Select a test explanation to start a clinical deep-dive.</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white rounded-tr-none' 
                : 'bg-white border border-slate-200 text-slate-700 shadow-sm rounded-tl-none'
            }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-none shadow-sm flex gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce"></div>
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce delay-100"></div>
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce delay-200"></div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-t border-slate-100">
        <div className="relative">
          <textarea 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            placeholder="Ask about complications or management..."
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm transition-all"
            rows={2}
          />
          <button 
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading}
            className="absolute bottom-3 right-3 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIInsightPanel;
