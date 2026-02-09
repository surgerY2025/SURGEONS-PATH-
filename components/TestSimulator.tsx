
import React, { useState, useEffect, useMemo } from 'react';
import { generatePracticeTest, analyzeTestPerformance } from '../services/geminiService';
import { ExamQuestion, SimulationHistoryItem } from '../types';

const TOPICS = [
  "Systemic Response to Injury and Metabolic Support",
  "Fluid and Electrolyte Management of the Surgical Patient",
  "Hemostasis, Surgical Bleeding, and Transfusion",
  "Shock",
  "Surgical Infections",
  "Trauma and Acute Care Surgery",
  "Burns",
  "Wound Healing",
  "Oncology",
  "Transplantation",
  "Patient Safety and Surgical Complications",
  "Physiologic Monitoring of the Surgical Patient",
  "Minimally Invasive Surgery and Robotics",
  "Molecular Biology, Genomic Medicine, and Precision Surgery",
  "Skin and Subcutaneous Tissue",
  "Breast",
  "Head and Neck",
  "Chest Wall, Lung, Mediastinum, and Pleura",
  "Congenital Heart Disease",
  "Acquired Heart Disease",
  "Thoracic Aneurysms and Aortic Dissection",
  "Arterial Disease",
  "Venous and Lymphatic Disease",
  "Esophagus and Diaphragmatic Hernia",
  "Stomach",
  "Bariatric Surgery",
  "Small Intestine",
  "Colon, Rectum, and Anus",
  "The Appendix",
  "Liver",
  "Gallbladder and the Extrahepatic Biliary System",
  "Pancreas",
  "Spleen",
  "Abdominal Wall, Omentum, Mesentery, and Retroperitoneum",
  "Inguinal Hernias",
  "Thyroid, Parathyroid, and Adrenal",
  "Pediatric Surgery",
  "Urology",
  "Gynecology",
  "Neurosurgery",
  "Orthopaedic Surgery",
  "Hand and Wrist",
  "Plastic and Reconstructive Surgery",
  "Surgical Considerations in the Elderly",
  "Enhanced Recovery After Surgery (ERAS)"
];

interface TestSimulatorProps {
  onAskGemini?: (question: string, explanation: string) => void;
}

type SortField = 'date' | 'score' | 'topic';
type SortDirection = 'asc' | 'desc';

interface ActiveSession {
  topic: string;
  questions: ExamQuestion[];
  currentIndex: number;
  userResults: { question: string, correct: boolean, explanation: string, userSelected: string | null }[];
  score: number;
}

const TestSimulator: React.FC<TestSimulatorProps> = ({ onAskGemini }) => {
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [userResults, setUserResults] = useState<{ question: string, correct: boolean, explanation: string, userSelected: string | null }[]>([]);
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [performanceAnalysis, setPerformanceAnalysis] = useState<string | null>(null);
  
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState<SimulationHistoryItem[]>([]);
  const [reviewItem, setReviewItem] = useState<SimulationHistoryItem | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);

  // Sorting State
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [historyTab, setHistoryTab] = useState<'sessions' | 'questions'>('sessions');
  const [questionSearch, setQuestionSearch] = useState('');

  useEffect(() => {
    const storedHistory = localStorage.getItem('surgeons_path_sim_history');
    if (storedHistory) {
      setHistoryItems(JSON.parse(storedHistory));
    }

    const storedActive = localStorage.getItem('surgeons_path_active_sim');
    if (storedActive) {
      setActiveSession(JSON.parse(storedActive));
    }
  }, []);

  // Sync active session to localStorage whenever state changes
  useEffect(() => {
    if (selectedTopic && questions.length > 0 && !isCompleted) {
      const session: ActiveSession = {
        topic: selectedTopic,
        questions,
        currentIndex,
        userResults,
        score
      };
      localStorage.setItem('surgeons_path_active_sim', JSON.stringify(session));
    }
  }, [selectedTopic, questions, currentIndex, userResults, score, isCompleted]);

  const saveToHistory = (item: SimulationHistoryItem) => {
    const updated = [item, ...historyItems].slice(0, 50);
    setHistoryItems(updated);
    localStorage.setItem('surgeons_path_sim_history', JSON.stringify(updated));
    localStorage.removeItem('surgeons_path_active_sim'); // Clear active session on completion
    setActiveSession(null);
  };

  const startTest = async (topic: string) => {
    setSelectedTopic(topic);
    setLoading(true);
    setIsCompleted(false);
    setScore(0);
    setCurrentIndex(0);
    setUserResults([]);
    setPerformanceAnalysis(null);
    setShowHistory(false);
    setReviewItem(null);
    try {
      const quiz = await generatePracticeTest(topic);
      setQuestions(quiz);
    } catch (e) {
      alert("Failed to load clinical simulation. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resumeSession = () => {
    if (!activeSession) return;
    setSelectedTopic(activeSession.topic);
    setQuestions(activeSession.questions);
    setCurrentIndex(activeSession.currentIndex);
    setUserResults(activeSession.userResults);
    setScore(activeSession.score);
    setIsCompleted(false);
    setShowExplanation(false);
    setSelectedOption(null);
    setShowHistory(false);
  };

  const handleOptionSelect = (option: string) => {
    if (showExplanation) return;
    setSelectedOption(option);
  };

  const handleSubmitAnswer = () => {
    const isCorrect = selectedOption === questions[currentIndex].correctAnswer;
    const newScore = isCorrect ? score + 1 : score;
    
    setScore(newScore);
    
    setUserResults(prev => [...prev, {
      question: questions[currentIndex].question,
      correct: isCorrect,
      explanation: questions[currentIndex].explanation,
      userSelected: selectedOption
    }]);

    setShowExplanation(true);
  };

  const handleNext = async () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setShowExplanation(false);
    } else {
      setIsCompleted(true);
      setAnalyzing(true);
      try {
        const finalResults = userResults; // Results were added in handleSubmitAnswer
        const analysis = await analyzeTestPerformance(selectedTopic!, finalResults);
        setPerformanceAnalysis(analysis);
        
        const historyItem: SimulationHistoryItem = {
          id: Date.now().toString(),
          topic: selectedTopic!,
          date: new Date().toLocaleString(),
          score: score,
          totalQuestions: questions.length,
          questions: questions,
          userResults: finalResults,
          analysis: analysis
        };
        saveToHistory(historyItem);
      } catch (err) {
        console.error("Performance analysis failed", err);
      } finally {
        setAnalyzing(false);
      }
    }
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this simulation record?")) return;
    const updated = historyItems.filter(item => item.id !== id);
    setHistoryItems(updated);
    localStorage.setItem('surgeons_path_sim_history', JSON.stringify(updated));
  };

  const sortedHistoryItems = useMemo(() => {
    return [...historyItems].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') {
        comparison = parseInt(a.id) - parseInt(b.id);
      } else if (sortField === 'score') {
        const scoreA = a.score / a.totalQuestions;
        const scoreB = b.score / b.totalQuestions;
        comparison = scoreA - scoreB;
      } else if (sortField === 'topic') {
        comparison = a.topic.localeCompare(b.topic);
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [historyItems, sortField, sortDirection]);

  const allAnsweredQuestions = useMemo(() => {
    const flattened = historyItems.flatMap(item => 
      item.userResults.map(res => ({
        ...res,
        topic: item.topic,
        date: item.date,
        sessionId: item.id
      }))
    );
    
    if (!questionSearch) return flattened;
    return flattened.filter(q => 
      q.question.toLowerCase().includes(questionSearch.toLowerCase()) || 
      q.topic.toLowerCase().includes(questionSearch.toLowerCase())
    );
  }, [historyItems, questionSearch]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-96">
      <div className="w-20 h-20 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="mt-8 text-slate-800 font-bold text-xl">Generating 50-Question Simulation...</p>
      <p className="text-slate-400 text-sm mt-2 max-w-sm text-center">Referencing ATLS, NCCN, and Schwartz’s for diagnostic & management accuracy.</p>
    </div>
  );

  if (showHistory) return (
    <div className="space-y-8 animate-in slide-in-from-left-4 duration-300">
      <div className="flex justify-between items-center bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Simulation Library</h2>
          <p className="text-slate-500 mt-1">Review your past performance and specific clinical questions.</p>
        </div>
        <button 
          onClick={() => setShowHistory(false)}
          className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg"
        >
          Back to Selection
        </button>
      </div>

      <div className="flex border-b border-slate-200">
        <button 
          onClick={() => setHistoryTab('sessions')}
          className={`px-8 py-4 font-bold text-sm transition-all border-b-2 ${historyTab === 'sessions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          Past Sessions
        </button>
        <button 
          onClick={() => setHistoryTab('questions')}
          className={`px-8 py-4 font-bold text-sm transition-all border-b-2 ${historyTab === 'questions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          Mastery Archive (All Answered Questions)
        </button>
      </div>

      {historyTab === 'sessions' ? (
        <div className="space-y-6">
          {/* Sorting Controls */}
          {historyItems.length > 0 && (
            <div className="flex items-center gap-4 bg-slate-100/50 p-4 rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-2">Sort Sessions:</span>
              <div className="flex gap-2">
                {[{ id: 'date', label: 'Recent', icon: '📅' }, { id: 'score', label: 'Score', icon: '🎯' }, { id: 'topic', label: 'Topic', icon: '🏷️' }].map((btn) => (
                  <button
                    key={btn.id}
                    onClick={() => toggleSort(btn.id as SortField)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${sortField === btn.id ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200'}`}
                  >
                    <span>{btn.icon}</span> {btn.label}
                    {sortField === btn.id && <svg className={`w-3 h-3 transition-transform ${sortDirection === 'asc' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 pb-20">
            {historyItems.length === 0 ? (
              <div className="p-24 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200 text-slate-400">
                <p className="font-bold text-lg">No sessions found.</p>
              </div>
            ) : (
              sortedHistoryItems.map((item) => (
                <div key={item.id} onClick={() => setReviewItem(item)} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:border-blue-500 transition-all cursor-pointer group flex justify-between items-center">
                  <div className="flex items-center gap-8">
                    <div className={`w-20 h-20 rounded-3xl flex flex-col items-center justify-center font-black shadow-sm ${(item.score / item.totalQuestions) >= 0.7 ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                      <span className="text-2xl">{Math.round((item.score / item.totalQuestions) * 100)}%</span>
                      <span className="text-[10px] uppercase tracking-tighter opacity-60">Score</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors text-xl leading-tight">{item.topic}</h4>
                      <p className="text-xs text-slate-400 mt-2 flex items-center gap-2">
                        <span className="p-1 bg-slate-100 rounded text-slate-500 font-bold tracking-widest uppercase text-[9px]">{item.totalQuestions} Questions</span>
                        <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                        {item.date}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <button className="px-6 py-3 bg-slate-50 text-slate-600 rounded-2xl text-xs font-bold hover:bg-slate-100">Review Test</button>
                    <button onClick={(e) => deleteHistoryItem(item.id, e)} className="p-3 text-slate-200 hover:text-rose-500 transition-colors bg-white rounded-xl border border-slate-100">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6 pb-20">
          <div className="relative">
             <input 
              type="text" 
              placeholder="Search through all clinical scenarios you've answered..."
              value={questionSearch}
              onChange={(e) => setQuestionSearch(e.target.value)}
              className="w-full px-12 py-5 bg-white border border-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
             />
             <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>

          <div className="space-y-4">
            {allAnsweredQuestions.length === 0 ? (
              <div className="p-24 text-center text-slate-400">No questions match your search.</div>
            ) : (
              allAnsweredQuestions.map((res, i) => (
                <div key={i} className={`p-8 bg-white rounded-3xl border ${res.correct ? 'border-slate-100' : 'border-rose-100 bg-rose-50/10'} shadow-sm`}>
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{res.topic}</span>
                      <h4 className="font-bold text-slate-800 text-lg leading-relaxed">{res.question}</h4>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${res.correct ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                      {res.correct ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Your Selection</p>
                      <p className="text-sm font-semibold text-slate-700">{res.userSelected || "Skipped"}</p>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                       <p className="text-[10px] font-bold text-blue-600 uppercase mb-1">Clinical Rationale</p>
                       <p className="text-sm font-medium text-slate-700 line-clamp-3 hover:line-clamp-none transition-all cursor-pointer">{res.explanation}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {reviewItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-8">
          <div className="bg-white w-full max-w-5xl h-full rounded-[3rem] shadow-2xl overflow-hidden flex flex-col">
            <div className="p-8 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <span className="text-xs font-bold text-blue-400 uppercase tracking-widest block mb-1">Archived Simulation Analysis</span>
                <h3 className="text-2xl font-bold">{reviewItem.topic}</h3>
              </div>
              <button onClick={() => setReviewItem(null)} className="p-2 hover:bg-white/10 rounded-full text-white">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-10 space-y-12">
              <section className="bg-blue-50 p-8 rounded-[2rem] border border-blue-100">
                <h4 className="text-sm font-bold text-blue-800 uppercase tracking-widest mb-4">Gemini Performance Insight</h4>
                <div className="prose prose-slate max-w-none text-slate-700 whitespace-pre-wrap font-medium">{reviewItem.analysis}</div>
              </section>

              <section className="space-y-6 pb-12">
                <h4 className="text-xl font-bold text-slate-900">Question-by-Question Breakdown</h4>
                <div className="space-y-4">
                  {reviewItem.userResults.map((res, i) => (
                    <div key={i} className={`p-6 rounded-2xl border ${res.correct ? 'bg-white border-emerald-100' : 'bg-rose-50/30 border-rose-100'}`}>
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div className="flex items-center gap-3">
                           <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${res.correct ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                             {i + 1}
                           </span>
                           <span className="font-bold text-slate-800">{res.question}</span>
                        </div>
                        {res.correct ? (
                          <span className="text-xs font-bold text-emerald-600 bg-emerald-100 px-3 py-1 rounded-full uppercase tracking-widest">Correct</span>
                        ) : (
                          <span className="text-xs font-bold text-rose-600 bg-rose-100 px-3 py-1 rounded-full uppercase tracking-widest">Incorrect</span>
                        )}
                      </div>
                      <div className="pl-11">
                        <p className="text-sm text-slate-500 mb-2">Your Answer: <span className="font-bold text-slate-700">{res.userSelected || "No answer"}</span></p>
                        <div className="p-4 bg-white/50 rounded-xl border border-slate-100">
                          <p className="text-sm text-slate-700 leading-relaxed italic">{res.explanation}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isCompleted) return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="text-center bg-white p-12 rounded-[3rem] shadow-xl border border-slate-100">
        <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center text-5xl mx-auto mb-8">🎖️</div>
        <h2 className="text-3xl font-bold">Simulation Finished</h2>
        <p className="text-slate-500 mt-2 font-medium">{selectedTopic}</p>
        <div className="mt-8 text-7xl font-extrabold text-blue-600">{Math.round((score / questions.length) * 100)}%</div>
        <p className="mt-4 text-slate-400 font-bold tracking-widest uppercase text-xs">Score: {score} / {questions.length}</p>
      </div>

      <div className="bg-white p-10 rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
        <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
          <span className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">🧠</span> Deep Feedback & Study Path
        </h3>
        {analyzing ? (
          <div className="py-12 flex flex-col items-center">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-slate-500 text-sm font-medium">Gemini is analyzing your clinical decision path...</p>
          </div>
        ) : performanceAnalysis ? (
          <div className="prose prose-slate max-w-none">
            <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 text-slate-700 leading-relaxed whitespace-pre-wrap font-medium">{performanceAnalysis}</div>
          </div>
        ) : <p className="text-slate-400 italic">No analysis available.</p>}
      </div>

      <div className="flex gap-4">
        <button onClick={() => startTest(selectedTopic!)} className="flex-1 py-5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 shadow-xl transition-all">New Simulation</button>
        <button onClick={() => setSelectedTopic(null)} className="flex-1 py-5 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-50 shadow-sm transition-all">Choose Topic</button>
      </div>
    </div>
  );

  if (!selectedTopic) return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-500">
      <div className="flex justify-between items-end">
        <div className="text-left max-w-2xl">
          <h2 className="text-4xl font-black tracking-tight text-slate-900">Clinical Test Simulator</h2>
          <p className="text-slate-500 mt-3 text-lg">Select a sub-category to generate a high-yield board simulation session (50 Questions).</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setShowHistory(true)}
            className="px-8 py-4 bg-white border-2 border-slate-100 text-slate-600 rounded-2xl font-bold shadow-sm hover:border-blue-500 hover:text-blue-600 transition-all flex items-center gap-3"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Study Archive ({historyItems.length})
          </button>
        </div>
      </div>

      {activeSession && (
        <div className="bg-blue-600 p-8 rounded-[3rem] text-white shadow-xl shadow-blue-600/20 flex flex-col md:flex-row justify-between items-center gap-6">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-white/10 rounded-3xl flex items-center justify-center text-3xl">⏳</div>
              <div>
                <h3 className="text-xl font-bold">Unfinished Simulation</h3>
                <p className="text-blue-100 text-sm">You were studying: {activeSession.topic}</p>
                <p className="text-blue-200 text-xs mt-1">Progress: {activeSession.currentIndex + 1} / {activeSession.questions.length} • Score: {activeSession.score}</p>
              </div>
           </div>
           <div className="flex gap-3">
              <button 
                onClick={resumeSession}
                className="px-8 py-4 bg-white text-blue-600 rounded-2xl font-bold hover:bg-blue-50 transition-all shadow-lg"
              >
                Resume Progress
              </button>
              <button 
                onClick={() => {
                  if(confirm("Abandon current progress and start fresh?")) {
                    localStorage.removeItem('surgeons_path_active_sim');
                    setActiveSession(null);
                  }
                }}
                className="px-6 py-4 bg-blue-700 text-blue-100 rounded-2xl font-bold hover:bg-blue-800 transition-all"
              >
                Discard
              </button>
           </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {TOPICS.map((topic, idx) => (
          <button key={idx} onClick={() => startTest(topic)} className="text-left p-6 bg-white border border-slate-100 rounded-3xl hover:border-blue-600 hover:shadow-xl hover:shadow-blue-900/5 transition-all group flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Category {idx + 1}</span>
              <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </span>
            </div>
            <span className="font-bold text-slate-800 leading-tight group-hover:text-blue-600 transition-colors">{topic}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-300">
      <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden">
        <div className="bg-slate-900 px-10 py-6 border-b border-white/5 flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Board Simulator Mode</span>
            <span className="text-sm font-bold text-white truncate max-w-xs">{selectedTopic}</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Current Score</span>
              <span className="text-white font-black">{score} / {currentIndex + (showExplanation ? 1 : 0)}</span>
            </div>
            <button onClick={() => setSelectedTopic(null)} className="p-2 text-slate-500 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>
        
        <div className="p-10 lg:p-14">
          <div className="flex items-center gap-3 mb-8">
            <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[10px] font-bold tracking-widest uppercase">
              Scenario {currentIndex + 1} of {questions.length}
            </span>
          </div>

          <h3 className="text-2xl font-bold leading-relaxed mb-12 text-slate-900">{questions[currentIndex].question}</h3>

          <div className="space-y-4">
            {questions[currentIndex].options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => handleOptionSelect(option)}
                disabled={showExplanation}
                className={`w-full text-left p-6 rounded-[1.5rem] border-2 transition-all flex items-center justify-between group ${selectedOption === option ? 'border-blue-600 bg-blue-50' : 'border-slate-50 hover:border-slate-200 bg-white'} ${showExplanation && option === questions[currentIndex].correctAnswer ? 'border-emerald-500 bg-emerald-50 !opacity-100' : showExplanation && selectedOption === option && option !== questions[currentIndex].correctAnswer ? 'border-rose-500 bg-rose-50' : showExplanation ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center gap-5">
                   <span className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm transition-all ${selectedOption === option ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                     {String.fromCharCode(65 + idx)}
                   </span>
                   <span className={`font-semibold text-lg ${selectedOption === option ? 'text-blue-900' : 'text-slate-700'}`}>{option}</span>
                </div>
                {showExplanation && option === questions[currentIndex].correctAnswer && (
                  <div className="w-8 h-8 bg-emerald-500 text-white rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  </div>
                )}
              </button>
            ))}
          </div>

          {showExplanation && (
            <div className="mt-12 p-10 bg-blue-50/40 rounded-[2rem] border border-blue-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-blue-600 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest">Clinical Rationale</span>
                </div>
                <button onClick={() => onAskGemini?.(questions[currentIndex].question, questions[currentIndex].explanation)} className="text-[10px] font-bold text-blue-700 bg-white border border-blue-200 px-4 py-2 rounded-xl hover:bg-blue-50 transition-all">Deep Tutorial</button>
              </div>
              <p className="text-slate-700 leading-relaxed text-lg font-medium">{questions[currentIndex].explanation}</p>
            </div>
          )}

          <div className="mt-16 pt-10 border-t border-slate-100 flex justify-between items-center">
             <div className="flex items-center gap-4">
                <div className="w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                   <div className="h-full bg-slate-900 transition-all duration-700" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}></div>
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Progress</span>
             </div>
             <div className="flex gap-4">
              {!showExplanation ? (
                <button onClick={handleSubmitAnswer} disabled={!selectedOption} className="px-12 py-5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 disabled:bg-slate-100 shadow-xl transition-all">Confirm Choice</button>
              ) : (
                <button onClick={handleNext} className="px-12 py-5 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 shadow-xl transition-all">Next Scenario</button>
              )}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestSimulator;
