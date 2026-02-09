
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { UserStats, TopicProgress, View } from '../types';

interface DashboardProps {
  stats: UserStats;
  topicProgress: TopicProgress[];
  onViewChange: (view: View) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ stats, topicProgress, onViewChange }) => {
  const chartData = stats.weeklyHours.map((hours, i) => ({
    day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
    hours
  }));

  const criticalTopics = topicProgress.filter(t => t.recallStatus === 'Critical' || t.recallStatus === 'Guarded');

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Clinical Study Status</h2>
          <p className="text-slate-500 mt-1">Spaced Repetition is active. {stats.cardsDueToday} items require immediate review.</p>
        </div>
        <div className="bg-white px-6 py-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="relative w-12 h-12">
            <svg className="w-12 h-12 transform -rotate-90">
              <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-100" />
              <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" 
                strokeDasharray={125.6} 
                strokeDashoffset={125.6 * (1 - stats.dailyGoalProgress / 100)} 
                className="text-blue-600 transition-all duration-1000" 
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{stats.dailyGoalProgress}%</span>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Daily Goal</p>
            <p className="text-sm font-semibold text-slate-700">Active Recall Targets</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Rounds Queue */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="p-1.5 bg-rose-100 text-rose-600 rounded-lg">🩺</span>
                Daily Rounds: High Priority Reviews
              </h3>
              <button 
                onClick={() => onViewChange(View.FLASHCARDS)}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Clear Queue →
              </button>
            </div>
            <div className="space-y-3">
              {criticalTopics.map((topic, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-200 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${topic.recallStatus === 'Critical' ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'}`}></div>
                    <div>
                      <p className="font-semibold text-slate-800">{topic.topic}</p>
                      <p className="text-xs text-slate-400">Due for review: {new Date(topic.nextReviewDue).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider ${
                      topic.recallStatus === 'Critical' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
                    }`}>
                      {topic.recallStatus}
                    </span>
                    <button className="opacity-0 group-hover:opacity-100 p-2 bg-white rounded-lg shadow-sm border border-slate-200 text-blue-600 transition-opacity">
                      Start Recall
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <h3 className="text-lg font-bold mb-6">Study Intensity (Spaced Repetition Load)</h3>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                  <Area type="monotone" dataKey="hours" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorHours)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Stats & Reminders Sidebar */}
        <div className="space-y-6">
          <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl">
            <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Recall Reminder</h4>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-xl shrink-0">⏰</div>
                <div>
                  <p className="font-semibold">Next Test Cycle</p>
                  <p className="text-xs text-slate-400">Scheduled for tomorrow after morning rounds (08:30)</p>
                </div>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <p className="text-xs text-blue-400 font-bold mb-1">PRO TIP</p>
                <p className="text-sm text-slate-300">"Mastering Vascular Anatomy requires 3 recall cycles over 7 days for 90% retention."</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <h3 className="text-lg font-bold mb-6">Retention Strength</h3>
            <div className="space-y-4">
              {topicProgress.slice(0, 4).map((tp, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-600 uppercase tracking-wider">{tp.topic}</span>
                    <span className="text-blue-600 font-bold">{tp.masteryLevel}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-blue-600 h-full transition-all duration-1000"
                      style={{ width: `${tp.masteryLevel}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
