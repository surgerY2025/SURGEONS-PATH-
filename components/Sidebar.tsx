
import React from 'react';
import { View } from '../types';

interface SidebarProps {
  currentView: View;
  onViewChange: (view: View) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const menuItems = [
    { id: View.DASHBOARD, label: 'Dashboard', icon: '📊' },
    { id: View.FLASHCARDS, label: 'Flashcards', icon: '📇' },
    { id: View.TESTS, label: 'Test Simulator', icon: '📝' },
    { id: View.MY_EXAMS, label: 'My Exams (PDF)', icon: '📂' },
    { id: View.AI_ASSISTANT, label: 'AI Tutor', icon: '🧠' },
    { id: View.SETTINGS, label: 'Settings', icon: '⚙️' },
  ];

  return (
    <div className="w-64 bg-slate-900 h-screen fixed left-0 top-0 text-white flex flex-col p-4">
      <div className="mb-8 px-2 flex items-center gap-3">
        <div className="bg-blue-500 p-2 rounded-lg shadow-lg shadow-blue-500/20">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
        <h1 className="text-xl font-bold tracking-tight">SurgeonsPath</h1>
      </div>
      
      <nav className="flex-1 space-y-1">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onViewChange(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              currentView === item.id 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="font-medium text-sm">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="mt-auto p-4 bg-slate-800/50 rounded-2xl">
        <p className="text-[10px] text-slate-500 mb-2 font-bold uppercase tracking-widest">Next Shift</p>
        <p className="text-sm font-semibold text-slate-200">Surgery Rotation - 06:00 AM</p>
      </div>
    </div>
  );
};

export default Sidebar;
