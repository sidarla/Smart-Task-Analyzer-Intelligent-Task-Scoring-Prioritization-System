import React, { useState, useEffect, useCallback } from 'react';
import { Plus, BarChart2, Zap, AlertTriangle, Upload, BrainCircuit, Check, Trash2, GitMerge } from 'lucide-react';
import { Task, PriorityStrategy, AnalysisResult } from './types';
import { analyzeTasks } from './services/taskLogic';
import { getAIProductivityCoaching } from './services/geminiService';
import { EisenhowerMatrix } from './components/EisenhowerMatrix';

// Default tasks for demo
const INITIAL_TASKS: Task[] = [
  { id: '1', title: 'Fix Login Bug', due_date: '2023-11-01', estimated_hours: 3, importance: 9, dependencies: [] },
  { id: '2', title: 'Update Documentation', due_date: '2025-12-01', estimated_hours: 2, importance: 4, dependencies: [] },
  { id: '3', title: 'Database Migration', due_date: '2024-01-15', estimated_hours: 8, importance: 10, dependencies: [] },
  { id: '4', title: 'Team Meeting', due_date: new Date().toISOString().split('T')[0], estimated_hours: 1, importance: 6, dependencies: [] },
  { id: '5', title: 'Refactor Auth Middleware', due_date: '2023-12-20', estimated_hours: 5, importance: 7, dependencies: ['1'] }, // Blocks on 1
];

function App() {
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [strategy, setStrategy] = useState<PriorityStrategy>(PriorityStrategy.SMART_BALANCE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [view, setView] = useState<'list' | 'matrix'>('list');
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showJsonInput, setShowJsonInput] = useState(false);
  const [jsonInput, setJsonInput] = useState('');

  // New Task Form State
  const [newTask, setNewTask] = useState<Partial<Task>>({
    title: '', due_date: '', estimated_hours: 1, importance: 5, dependencies: []
  });

  // Analyze whenever tasks or strategy changes
  useEffect(() => {
    const analysis = analyzeTasks(tasks, strategy);
    setResult(analysis);
  }, [tasks, strategy]);

  const handleAddTask = () => {
    if (!newTask.title || !newTask.due_date) return;
    const task: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title: newTask.title,
      due_date: newTask.due_date,
      estimated_hours: Number(newTask.estimated_hours),
      importance: Number(newTask.importance),
      dependencies: [] // Simple form doesn't handle complex deps, use JSON for that
    };
    setTasks([...tasks, task]);
    setNewTask({ title: '', due_date: '', estimated_hours: 1, importance: 5, dependencies: [] });
  };

  const handleJsonImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (Array.isArray(parsed)) {
        setTasks(parsed);
        setShowJsonInput(false);
        setJsonInput('');
      } else {
        alert("JSON must be an array of task objects.");
      }
    } catch (e) {
      alert("Invalid JSON format.");
    }
  };

  const getAiCoaching = async () => {
    if (!result?.sortedTasks) return;
    setIsAiLoading(true);
    const advice = await getAIProductivityCoaching(result.sortedTasks);
    setAiAdvice(advice);
    setIsAiLoading(false);
  };

  const removeTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-700/50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
              PrioritAI
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowJsonInput(!showJsonInput)}
              className="text-xs font-medium text-slate-400 hover:text-white transition-colors flex items-center gap-1"
            >
              <Upload className="w-3 h-3" /> Import JSON
            </button>
            <div className="h-4 w-px bg-slate-700"></div>
            <select 
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as PriorityStrategy)}
              className="bg-slate-800 border border-slate-700 text-xs rounded-md px-2 py-1.5 focus:ring-1 focus:ring-indigo-500 outline-none text-slate-200"
            >
              {Object.values(PriorityStrategy).map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Task Input & List */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* JSON Input Modal Area */}
          {showJsonInput && (
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 animate-in fade-in slide-in-from-top-4">
              <textarea 
                className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-xs font-mono h-32 focus:ring-1 focus:ring-indigo-500 outline-none"
                placeholder='[{"id": "1", "title": "Task", "due_date": "2024-01-01", ...}]'
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
              />
              <div className="flex justify-end gap-2 mt-2">
                <button onClick={() => setShowJsonInput(false)} className="px-3 py-1 text-xs text-slate-400">Cancel</button>
                <button onClick={handleJsonImport} className="px-3 py-1 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-500">Parse Tasks</button>
              </div>
            </div>
          )}

          {/* Quick Add Form */}
          <div className="bg-slate-800/40 p-1 rounded-xl border border-slate-700/50 flex gap-2 items-center pr-2">
             <input 
                type="text" 
                placeholder="New task title..." 
                className="bg-transparent px-4 py-3 outline-none flex-grow text-sm"
                value={newTask.title}
                onChange={(e) => setNewTask({...newTask, title: e.target.value})}
             />
             <input 
                type="date" 
                className="bg-slate-800 text-slate-400 rounded px-2 py-1.5 text-xs outline-none border border-slate-700 focus:border-indigo-500"
                value={newTask.due_date}
                onChange={(e) => setNewTask({...newTask, due_date: e.target.value})}
             />
             <div className="flex items-center gap-1 bg-slate-800 rounded px-2 py-1.5 border border-slate-700">
                <span className="text-[10px] text-slate-500 uppercase font-bold">Imp</span>
                <input 
                  type="number" min="1" max="10"
                  className="w-8 bg-transparent text-xs text-center outline-none"
                  value={newTask.importance}
                  onChange={(e) => setNewTask({...newTask, importance: parseInt(e.target.value)})}
                />
             </div>
             <button 
                onClick={handleAddTask}
                className="w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center text-white transition-colors"
             >
                <Plus className="w-5 h-5" />
             </button>
          </div>

          {/* Circular Dependency Warning */}
          {result && result.circularDependencies.length > 0 && (
             <div className="bg-red-900/20 border border-red-500/50 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                   <h3 className="text-sm font-bold text-red-400">Circular Logic Detected</h3>
                   <p className="text-xs text-red-300/80 mt-1">The following dependency loops were found. Scores may be inaccurate.</p>
                   <ul className="mt-2 text-xs font-mono text-red-200 list-disc list-inside">
                      {result.circularDependencies.map((cycle, i) => (
                        <li key={i}>{cycle.join(' → ')}</li>
                      ))}
                   </ul>
                </div>
             </div>
          )}

          {/* Task List Header */}
          <div className="flex items-center justify-between px-2">
            <h2 className="text-sm font-semibold text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
              Analyzed Queue
            </h2>
            <div className="flex gap-2">
              <button 
                onClick={() => setView('list')}
                className={`p-1.5 rounded ${view === 'list' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}
              >
                <BarChart2 className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setView('matrix')}
                className={`p-1.5 rounded ${view === 'matrix' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}
              >
                 <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              </button>
            </div>
          </div>

          {/* Tasks Display */}
          <div className="space-y-3">
             {view === 'list' ? (
                result?.sortedTasks.map((task, idx) => (
                  <div 
                    key={task.id} 
                    className={`
                      relative group p-4 rounded-xl border transition-all duration-300
                      ${idx === 0 ? 'bg-indigo-900/10 border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.1)]' : 'bg-slate-800 border-slate-700 hover:border-slate-600'}
                      ${task.isBlocked ? 'opacity-60 grayscale-[0.5]' : ''}
                    `}
                  >
                    <div className="flex justify-between items-start">
                       <div className="flex items-start gap-3">
                          <div className={`
                            w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0
                            ${idx === 0 ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}
                          `}>
                            {idx + 1}
                          </div>
                          <div>
                            <h3 className={`font-semibold ${task.isBlocked ? 'text-slate-400 line-through decoration-slate-600' : 'text-slate-100'}`}>
                              {task.title}
                            </h3>
                            <div className="flex flex-wrap gap-2 mt-2">
                               <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                                  task.urgencyLabel === 'Critical' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                                  task.urgencyLabel === 'High' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                                  'bg-slate-700 text-slate-400 border-slate-600'
                               }`}>
                                  {task.urgencyLabel}
                               </span>
                               <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700/50 text-slate-400 border border-slate-700">
                                  Score: {task.score}
                               </span>
                               {task.isBlocked && (
                                 <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-900/30 text-red-400 border border-red-900/50 flex items-center gap-1">
                                    <GitMerge className="w-3 h-3" /> Blocked
                                 </span>
                               )}
                            </div>
                          </div>
                       </div>
                       
                       <div className="flex flex-col items-end gap-1">
                          <span className={`text-xs ${task.daysRemaining < 0 ? 'text-red-400 font-bold' : 'text-slate-400'}`}>
                             {task.daysRemaining < 0 ? `${Math.abs(task.daysRemaining)}d overdue` : task.daysRemaining === 0 ? 'Due Today' : `${task.daysRemaining}d left`}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            Effort: {task.estimated_hours}h • Imp: {task.importance}
                          </span>
                          <button 
                            onClick={() => removeTask(task.id)}
                            className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity mt-1"
                          >
                             <Trash2 className="w-4 h-4" />
                          </button>
                       </div>
                    </div>
                    
                    {/* Explanation Footer */}
                    <div className="mt-3 pt-3 border-t border-slate-700/50 flex items-center gap-2">
                       <BrainCircuit className="w-3 h-3 text-indigo-400" />
                       <p className="text-xs text-indigo-200/60">{task.explanation}</p>
                    </div>
                  </div>
                ))
             ) : (
                <div className="h-[500px]">
                  {result && <EisenhowerMatrix tasks={result.sortedTasks} />}
                </div>
             )}
          </div>
        </div>

        {/* Right Column: AI & Stats */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* AI Coach Widget */}
          <div className="bg-gradient-to-b from-slate-800 to-slate-900 rounded-xl border border-slate-700 p-5 sticky top-24">
             <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold flex items-center gap-2 text-indigo-400">
                   <div className="relative">
                     <BrainCircuit className="w-5 h-5" />
                     <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full animate-ping"></span>
                   </div>
                   Gemini Coach
                </h3>
             </div>

             {!aiAdvice ? (
                <div className="text-center py-8">
                   <p className="text-sm text-slate-400 mb-4">Ready to analyze your schedule?</p>
                   <button 
                      onClick={getAiCoaching}
                      disabled={isAiLoading || tasks.length === 0}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-500/20"
                   >
                      {isAiLoading ? 'Thinking...' : 'Generate Daily Plan'}
                   </button>
                </div>
             ) : (
                <div className="prose prose-invert prose-sm max-w-none">
                  <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-line bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
                    {aiAdvice}
                  </div>
                  <button 
                    onClick={() => setAiAdvice('')} 
                    className="w-full mt-4 text-xs text-slate-500 hover:text-indigo-400"
                  >
                    Clear Analysis
                  </button>
                </div>
             )}
          </div>

          {/* Simple Strategy Info */}
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
             <h4 className="text-sm font-semibold text-slate-300 mb-2">Current Strategy</h4>
             <p className="text-xs text-slate-400 mb-3">
               {strategy === PriorityStrategy.SMART_BALANCE && "Balancing all factors heavily."}
               {strategy === PriorityStrategy.FASTEST_WINS && "Prioritizing low effort tasks to clear the board."}
               {strategy === PriorityStrategy.HIGH_IMPACT && "Focusing purely on importance ratings."}
               {strategy === PriorityStrategy.DEADLINE_DRIVEN && "Emergency mode: Closest deadlines first."}
             </p>
             <div className="flex gap-2 text-[10px] text-slate-500 uppercase font-bold tracking-wider">
               <span>Algorithm Active</span>
               <span className="text-green-500">● Online</span>
             </div>
          </div>

        </div>
      </main>
    </div>
  );
}

export default App;