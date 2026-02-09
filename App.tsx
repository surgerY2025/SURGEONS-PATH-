
import React, { useState } from 'react';
import { View, UserStats, TopicProgress } from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Flashcards from './components/Flashcards';
import TestSimulator from './components/TestSimulator';
import AIAssistant from './components/AIAssistant';
import AIInsightPanel from './components/AIInsightPanel';
import MyExams from './components/MyExams';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [aiPanelContext, setAiPanelContext] = useState<{ question: string; explanation: string } | null>(null);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  
  const [stats, setStats] = useState<UserStats>({
    weeklyHours: [4, 6, 2, 8, 5, 10, 3],
    totalSessions: 142,
    averageTestScore: 78,
    cardsDueToday: 18,
    dailyGoalProgress: 65
  });
  
  const [topicProgress, setTopicProgress] = useState<TopicProgress[]>([
    { topic: 'Lower GI & Colorectal', masteryLevel: 85, recallStatus: 'Stable', lastStudied: '2023-11-01', nextReviewDue: '2023-11-15' },
    { topic: 'Vascular & Endovascular', masteryLevel: 42, recallStatus: 'Critical', lastStudied: '2023-10-28', nextReviewDue: '2023-11-03' },
    { topic: 'Breast & Endocrine', masteryLevel: 76, recallStatus: 'Guarded', lastStudied: '2023-10-30', nextReviewDue: '2023-11-05' },
    { topic: 'Trauma & Critical Care', masteryLevel: 91, recallStatus: 'Stable', lastStudied: '2023-11-02', nextReviewDue: '2023-11-20' },
    { topic: 'Surgical Oncology', masteryLevel: 58, recallStatus: 'Critical', lastStudied: '2023-10-25', nextReviewDue: '2023-11-04' },
  ]);

  const handleAskGemini = (question: string, explanation: string) => {
    setAiPanelContext({ question, explanation });
    setIsAiPanelOpen(true);
  };

  const renderView = () => {
    switch (currentView) {
      case View.DASHBOARD:
        return <Dashboard stats={stats} topicProgress={topicProgress} onViewChange={setCurrentView} />;
      case View.FLASHCARDS:
        return <Flashcards />;
      case View.TESTS:
        return <TestSimulator onAskGemini={handleAskGemini} />;
      case View.MY_EXAMS:
        return <MyExams onAskGemini={handleAskGemini} />;
      case View.AI_ASSISTANT:
        return <AIAssistant />;
      case View.SETTINGS:
        return (
          <div className="bg-white p-12 rounded-3xl border border-slate-100 text-center">
            <h2 className="text-2xl font-bold">Settings</h2>
            <p className="text-slate-500 mt-4">Manage your profile and study preferences.</p>
          </div>
        );
      default:
        return <Dashboard stats={stats} topicProgress={topicProgress} onViewChange={setCurrentView} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-hidden">
      <Sidebar currentView={currentView} onViewChange={setCurrentView} />
      
      <main className={`flex-1 ml-64 p-8 lg:p-12 overflow-y-auto transition-all duration-300 ${isAiPanelOpen ? 'mr-96' : ''}`}>
        <div className="max-w-6xl mx-auto pb-20">
          {renderView()}
        </div>
      </main>

      <AIInsightPanel 
        isOpen={isAiPanelOpen} 
        onClose={() => setIsAiPanelOpen(false)} 
        initialContext={aiPanelContext}
      />

      <div className="fixed bottom-8 right-8 flex flex-col gap-3 z-40">
        <button 
          title="Toggle Clinical Insight"
          className={`w-14 h-14 shadow-2xl rounded-full flex items-center justify-center transition-all duration-500 hover:scale-105 active:scale-95 ${isAiPanelOpen ? 'bg-slate-900 text-white translate-x-[-384px]' : 'bg-blue-600 text-white shadow-blue-600/30'}`}
          onClick={() => setIsAiPanelOpen(!isAiPanelOpen)}
        >
          {isAiPanelOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          )}
        </button>
      </div>
    </div>
  );
};

export default App;
