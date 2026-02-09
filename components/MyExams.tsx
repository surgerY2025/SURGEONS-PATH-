
import React, { useState, useRef, useEffect } from 'react';
import { parsePdfExam } from '../services/geminiService';
import { ExamQuestion, SavedExam } from '../types';

interface MyExamsProps {
  onAskGemini?: (question: string, explanation: string) => void;
}

const MyExams: React.FC<MyExamsProps> = ({ onAskGemini }) => {
  const [savedExams, setSavedExams] = useState<SavedExam[]>([]);
  const [activeQuestions, setActiveQuestions] = useState<ExamQuestion[]>([]);
  const [previewExam, setPreviewExam] = useState<SavedExam | null>(null);
  const [currentExamName, setCurrentExamName] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem('surgeons_path_exams');
    if (stored) setSavedExams(JSON.parse(stored));
  }, []);

  const saveExamsToLocal = (exams: SavedExam[]) => {
    localStorage.setItem('surgeons_path_exams', JSON.stringify(exams));
    setSavedExams(exams);
  };

  const checkAnswerMatch = (option: string, correctAnswer: string, options: string[]) => {
    const opt = option.trim().toLowerCase();
    const correct = correctAnswer.trim().toLowerCase();
    if (opt === correct) return true;
    const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const letterIdx = letters.indexOf(correct);
    if (letterIdx !== -1 && options[letterIdx]) {
      return options[letterIdx].trim().toLowerCase() === opt;
    }
    return false;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setLoadingStatus("Ingesting document...");

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const base64 = (e.target?.result as string).split(',')[1];
          const parsedQuestions = await parsePdfExam(base64);
          
          if (parsedQuestions.length === 0) throw new Error("No questions found.");

          const newExam: SavedExam = {
            id: Date.now().toString(),
            name: file.name.replace('.pdf', ''),
            date: new Date().toLocaleDateString(),
            questions: parsedQuestions
          };

          const updated = [newExam, ...savedExams];
          saveExamsToLocal(updated);
          startExam(newExam);
        } catch (err: any) {
          alert(`Analysis Error: ${err.message}`);
        } finally {
          setLoading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setLoading(false);
      alert("System error reading file.");
    }
  };

  const startExam = (exam: SavedExam) => {
    setActiveQuestions(exam.questions);
    setCurrentExamName(exam.name);
    setCurrentIndex(0);
    setScore(0);
    setIsCompleted(false);
    setSelectedOption(null);
    setShowExplanation(false);
    setPreviewExam(null);
  };

  const openPreview = (exam: SavedExam) => {
    setPreviewExam(exam);
    setActiveQuestions([]);
  };

  const deleteExam = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this exam from your library?")) return;
    const updated = savedExams.filter(ex => ex.id !== id);
    saveExamsToLocal(updated);
  };

  const handleSubmitAnswer = () => {
    const currentQ = activeQuestions[currentIndex];
    if (selectedOption && checkAnswerMatch(selectedOption, currentQ.correctAnswer, currentQ.options)) {
      setScore(prev => prev + 1);
    }
    setShowExplanation(true);
  };

  const handleNext = () => {
    if (currentIndex < activeQuestions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setShowExplanation(false);
    } else {
      setIsCompleted(true);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-96">
      <div className="w-20 h-20 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="mt-8 text-slate-800 font-bold text-lg">{loadingStatus}</p>
      <p className="text-slate-400 text-sm mt-2">Gemini is rationalizing every answer in the document...</p>
    </div>
  );

  // PREVIEW MODE: Browse Questions
  if (previewExam) return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex justify-between items-center bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
        <div>
          <button onClick={() => setPreviewExam(null)} className="text-xs font-bold text-blue-600 uppercase tracking-widest flex items-center gap-1 mb-2">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" strokeWidth="3"/></svg> Back to Library
          </button>
          <h2 className="text-3xl font-bold text-slate-900">{previewExam.name}</h2>
          <p className="text-slate-500 mt-1">Reviewing {previewExam.questions.length} clinical scenarios.</p>
        </div>
        <button 
          onClick={() => startExam(previewExam)} 
          className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 shadow-xl transition-all"
        >
          Start Test Session
        </button>
      </div>

      <div className="space-y-6">
        {previewExam.questions.map((q, idx) => (
          <div key={idx} className="bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-sm group">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs">{idx + 1}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Clinical Vignette</span>
            </div>
            
            <h3 className="text-xl font-bold text-slate-800 leading-relaxed mb-8">{q.question}</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-10">
              {q.options.map((opt, oIdx) => {
                const isCorrect = checkAnswerMatch(opt, q.correctAnswer, q.options);
                return (
                  <div key={oIdx} className={`p-4 rounded-2xl border text-sm flex items-center gap-3 ${isCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] ${isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    {opt}
                    {isCorrect && <svg className="w-4 h-4 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  </div>
                );
              })}
            </div>

            <div className="bg-blue-50/50 p-8 rounded-[2rem] border border-blue-100 relative">
              <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Study Rationale</span>
                <button 
                  onClick={() => onAskGemini?.(q.question, q.explanation)}
                  className="text-[10px] font-bold text-blue-700 underline"
                >
                  Consult AI Expert
                </button>
              </div>
              <p className="text-slate-700 text-sm leading-relaxed font-medium">{q.explanation}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (isCompleted) return (
    <div className="max-w-xl mx-auto text-center bg-white p-12 rounded-[2.5rem] shadow-xl border border-slate-100 mt-12">
      <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-4xl mx-auto mb-6">🩺</div>
      <h2 className="text-3xl font-bold">Exam Results: {currentExamName}</h2>
      <div className="mt-8 text-6xl font-extrabold text-blue-600">
        {Math.round((score / activeQuestions.length) * 100)}%
      </div>
      <p className="text-slate-500 mt-4 font-medium">Correct: {score} / {activeQuestions.length}</p>
      <div className="mt-12 flex gap-4">
        <button onClick={() => setIsCompleted(false)} className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800">Review Questions</button>
        <button onClick={() => setActiveQuestions([])} className="flex-1 py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-50">Back to Library</button>
      </div>
    </div>
  );

  if (activeQuestions.length === 0) return (
    <div className="space-y-12">
      <div className="bg-white p-12 rounded-[3rem] shadow-sm border border-slate-100 text-center relative overflow-hidden">
        <div className="relative z-10">
          <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center text-3xl mx-auto mb-8">📂</div>
          <h2 className="text-3xl font-bold tracking-tight mb-4">Clinical Exam Vault</h2>
          <p className="text-slate-500 mb-10 max-w-md mx-auto leading-relaxed">
            Upload any board prep PDF. Gemini will analyze all questions and save them to your local library for repeat practice.
          </p>
          <input type="file" accept="application/pdf" onChange={handleFileUpload} ref={fileInputRef} className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="px-12 py-5 bg-blue-600 text-white rounded-2xl font-bold shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all flex items-center gap-3 mx-auto">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            Add New Exam PDF
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
           <span className="p-1 bg-slate-100 rounded text-xs uppercase tracking-widest text-slate-500">Your Library</span>
           Saved Sessions
        </h3>
        
        {savedExams.length === 0 ? (
          <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-[2rem] text-slate-400">
            No saved exams yet. Start by uploading a clinical document above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {savedExams.map((exam) => (
              <div 
                key={exam.id} 
                className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:border-blue-500 transition-all group flex flex-col justify-between"
              >
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h4 className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors text-lg">{exam.name}</h4>
                    <p className="text-xs text-slate-400 mt-1">{exam.questions.length} Items • Saved on {exam.date}</p>
                  </div>
                  <button 
                    onClick={(e) => deleteExam(exam.id, e)}
                    className="p-2 text-slate-200 hover:text-rose-500 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
                
                <div className="flex gap-2">
                  <button 
                    onClick={() => startExam(exam)}
                    className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all"
                  >
                    Start Test
                  </button>
                  <button 
                    onClick={() => openPreview(exam)}
                    className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all"
                  >
                    Browse Questions
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-right-4 duration-300">
      <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
        <div className="bg-slate-900 px-8 py-5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Studying: {currentExamName}</span>
          </div>
          <button onClick={() => setActiveQuestions([])} className="text-xs font-bold text-slate-400 hover:text-white transition-colors uppercase tracking-widest">Exit to Library</button>
        </div>
        
        <div className="p-10 lg:p-14">
          <h3 className="text-2xl font-bold leading-snug mb-10 text-slate-800">
            {activeQuestions[currentIndex].question}
          </h3>

          <div className="space-y-4">
            {activeQuestions[currentIndex].options.map((option, idx) => {
              const currentQ = activeQuestions[currentIndex];
              const isCorrect = checkAnswerMatch(option, currentQ.correctAnswer, currentQ.options);
              const isSelected = selectedOption === option;
              
              let borderColor = 'border-slate-50';
              let bgColor = 'bg-white';
              let textColor = 'text-slate-700';

              if (isSelected) {
                borderColor = 'border-blue-600';
                bgColor = 'bg-blue-50';
              }

              if (showExplanation) {
                if (isCorrect) {
                  borderColor = 'border-emerald-500';
                  bgColor = 'bg-emerald-50';
                  textColor = 'text-emerald-900';
                } else if (isSelected) {
                  borderColor = 'border-rose-500';
                  bgColor = 'bg-rose-50';
                  textColor = 'text-rose-900';
                } else {
                  borderColor = 'border-slate-100';
                  bgColor = 'bg-slate-50/30';
                  textColor = 'text-slate-300 opacity-60';
                }
              }

              return (
                <button
                  key={idx}
                  disabled={showExplanation}
                  onClick={() => !showExplanation && setSelectedOption(option)}
                  className={`w-full text-left p-6 rounded-3xl border-2 transition-all flex items-center justify-between group ${borderColor} ${bgColor} ${textColor} ${!showExplanation && 'hover:border-slate-300'}`}
                >
                  <div className="flex items-center gap-5">
                    <span className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm transition-all shadow-sm ${
                      isSelected 
                        ? (showExplanation ? (isCorrect ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white') : 'bg-blue-600 text-white') 
                        : (showExplanation && isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500')
                    }`}>
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-semibold text-lg">{option}</span>
                      {showExplanation && (
                        <span className="text-[10px] font-bold uppercase tracking-widest mt-1">
                          {isCorrect ? 'Correct Decision Path' : (isSelected ? 'User Selection' : '')}
                        </span>
                      )}
                    </div>
                  </div>
                  {showExplanation && (
                    <div className="flex items-center">
                      {isCorrect && (
                        <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shadow-inner">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                      )}
                      {!isCorrect && isSelected && (
                        <div className="w-10 h-10 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center shadow-inner">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {showExplanation && (
            <div className={`mt-10 p-10 rounded-[2.5rem] border animate-in fade-in slide-in-from-bottom-4 duration-500 ${
              selectedOption && checkAnswerMatch(selectedOption, activeQuestions[currentIndex].correctAnswer, activeQuestions[currentIndex].options) ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'
            }`}>
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-sm ${
                    selectedOption && checkAnswerMatch(selectedOption, activeQuestions[currentIndex].correctAnswer, activeQuestions[currentIndex].options) ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}>
                    {selectedOption && checkAnswerMatch(selectedOption, activeQuestions[currentIndex].correctAnswer, activeQuestions[currentIndex].options) ? 'Clinical Success' : 'Rationale Review'}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Board Standard Analysis</span>
                </div>
                <button 
                  onClick={() => onAskGemini?.(activeQuestions[currentIndex].question, activeQuestions[currentIndex].explanation)} 
                  className="px-4 py-2 bg-white text-blue-600 border border-blue-200 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-blue-50 transition-all shadow-sm"
                >
                  Deep AI Consult
                </button>
              </div>
              <p className="text-slate-700 leading-relaxed font-medium text-lg">{activeQuestions[currentIndex].explanation}</p>
            </div>
          )}

          <div className="mt-12 pt-10 border-t border-slate-100 flex justify-between items-center">
             <div className="flex flex-col">
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Session Progress</span>
               <span className="text-sm font-bold text-slate-700">Item {currentIndex + 1} of {activeQuestions.length}</span>
             </div>
             <div className="flex gap-4">
              {!showExplanation ? (
                <button 
                  onClick={handleSubmitAnswer} 
                  disabled={!selectedOption} 
                  className="px-14 py-5 bg-slate-900 text-white rounded-[1.5rem] font-bold shadow-2xl shadow-slate-900/10 hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none transition-all active:scale-95"
                >
                  Lock In Answer
                </button>
              ) : (
                <button 
                  onClick={handleNext} 
                  className="px-14 py-5 bg-blue-600 text-white rounded-[1.5rem] font-bold shadow-2xl shadow-blue-600/20 hover:bg-blue-700 transition-all active:scale-95"
                >
                  {currentIndex === activeQuestions.length - 1 ? 'Final Analysis' : 'Next Clinical Scenario'}
                </button>
              )}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyExams;
