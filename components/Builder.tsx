
import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../contexts/AppContext';
import Preview from './Preview';
import CodeViewer from './CodeViewer';
import { DeviceType, AppVersion } from '../types';

interface PreviewError {
  message: string;
  line?: number;
  column?: number;
  stack?: string;
}

const UI_LIBRARY = [
  {
    name: 'Primary Button',
    description: 'Indigo rounded button with hover state',
    snippet: `const PrimaryButton = ({ children, onClick }) => (
  <button 
    onClick={onClick}
    className="px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-all shadow-md active:scale-95"
  >
    {children}
  </button>
);`,
    category: 'Forms'
  },
  {
    name: 'Pricing Card',
    description: 'Sleek card for subscription plans',
    snippet: `const PricingCard = ({ title, price, features }) => (
  <div className="bg-white border border-gray-100 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all">
    <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-4">{title}</h3>
    <div className="flex items-baseline mb-8">
      <span className="text-4xl font-extrabold text-gray-900">\${price}</span>
      <span className="text-gray-500 ml-2">/month</span>
    </div>
    <ul className="space-y-4 mb-8">
      {features.map((f, i) => (
        <li key={i} className="flex items-center text-gray-600 text-sm">
          <svg className="w-4 h-4 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          {f}
        </li>
      ))}
    </ul>
    <button className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold hover:bg-black transition-colors">
      Get Started
    </button>
  </div>
);`,
    category: 'Layout'
  },
  {
    name: 'Stat Card',
    description: 'Simple KPI display with trend',
    snippet: `const StatCard = ({ label, value, trend }) => (
  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
    <p className="text-xs font-bold text-gray-400 uppercase tracking-tight mb-1">{label}</p>
    <div className="flex items-end justify-between">
      <h4 className="text-2xl font-bold text-gray-900">{value}</h4>
      <span className="text-[10px] font-bold px-2 py-0.5 bg-green-50 text-green-600 rounded-full">+{trend}%</span>
    </div>
  </div>
);`,
    category: 'Dashboard'
  }
];

const Builder: React.FC = () => {
  const { 
    activeProject, 
    view, 
    status, 
    setView, 
    sendMessage, 
    selectProject,
    rollbackToVersion,
    undo,
    redo,
    insertCodeSnippet,
    fixCurrentCodeError,
    stopHealing,
    canUndo,
    canRedo
  } = useAppContext();

  const [promptInput, setPromptInput] = useState('');
  const [device, setDevice] = useState<DeviceType>('desktop');
  const [sidebarTab, setSidebarTab] = useState<'chat' | 'history' | 'components'>('chat');
  const [previewError, setPreviewError] = useState<PreviewError | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [healingTimer, setHealingTimer] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentCode = activeProject?.history.find(h => h.id === activeProject.currentVersionId)?.code || '';

  // Self-Healing Trigger Logic
  useEffect(() => {
    if (previewError && !status.isHealing && !status.isGenerating) {
      const timer = window.setTimeout(() => {
        fixCurrentCodeError(previewError.message, previewError.stack);
      }, 4000);
      
      setHealingTimer(4);
      const countdown = setInterval(() => {
        setHealingTimer(t => (t !== null && t > 0) ? t - 1 : 0);
      }, 1000);

      return () => {
        clearTimeout(timer);
        clearInterval(countdown);
        setHealingTimer(null);
      };
    }
  }, [previewError, status.isHealing, status.isGenerating]);

  // Simulate auto-save feedback
  useEffect(() => {
    if (activeProject?.lastUpdated) {
      setIsAutoSaving(true);
      const timer = setTimeout(() => setIsAutoSaving(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [activeProject?.lastUpdated]);

  useEffect(() => {
    if (sidebarTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeProject?.messages, status.isGenerating, sidebarTab]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PREVIEW_ERROR') {
        setPreviewError(event.data.error);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    setPreviewError(null);
  }, [currentCode]);

  if (!activeProject) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || status.isGenerating || status.isHealing) return;
    setPromptInput('');
    setSidebarTab('chat');
    await sendMessage(promptInput);
  };

  const exportComponent = () => {
    if (!currentCode) return;
    const blob = new Blob([currentCode], { type: 'text/typescript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.name.toLowerCase().replace(/\s+/g, '-')}.tsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getDeviceWidth = () => {
    switch(device) {
      case 'mobile': return 'max-w-[375px]';
      case 'tablet': return 'max-w-[768px]';
      default: return 'max-w-full';
    }
  };

  return (
    <div className="flex h-screen w-full bg-white overflow-hidden text-gray-900">
      {/* Sidebar */}
      <div className="w-80 md:w-[400px] flex flex-col border-r border-gray-100 bg-white z-20">
        <div className="p-4 border-b border-gray-50 flex items-center justify-between">
          <button onClick={() => selectProject(null)} className="p-2 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-all">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
          </button>
          
          <div className="flex bg-gray-100 p-1 rounded-xl mx-2">
            {['chat', 'history', 'components'].map(tab => (
              <button 
                key={tab}
                onClick={() => setSidebarTab(tab as any)}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all capitalize ${sidebarTab === tab ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="w-9"></div>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-50/30">
          {sidebarTab === 'chat' && (
            <div className="p-4 space-y-6">
              {activeProject.messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white text-gray-800 rounded-tl-none border border-gray-100'}`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {(status.isGenerating || status.isHealing) && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-100 text-gray-500 rounded-2xl rounded-tl-none px-4 py-3 text-sm flex items-center space-x-3 shadow-sm">
                    <div className="flex space-x-1">
                      <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${status.isHealing ? 'bg-purple-500' : 'bg-indigo-400'}`}></div>
                      <div className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0.2s] ${status.isHealing ? 'bg-purple-500' : 'bg-indigo-400'}`}></div>
                      <div className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0.4s] ${status.isHealing ? 'bg-purple-500' : 'bg-indigo-400'}`}></div>
                    </div>
                    <span className="font-bold text-[10px] uppercase tracking-wider">{status.isHealing ? 'Self-Healing App...' : 'Generating Code...'}</span>
                    {status.isHealing && (
                      <button 
                        onClick={stopHealing}
                        className="ml-2 p-1 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                        title="Stop Healing"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
          {sidebarTab === 'history' && (
            <div className="p-4 space-y-3">
              {activeProject.history.slice().reverse().map((v, i) => (
                <button key={v.id} onClick={() => rollbackToVersion(v.id)} className={`w-full text-left p-4 rounded-2xl border transition-all ${activeProject.currentVersionId === v.id ? 'bg-white border-indigo-200 shadow-md' : 'bg-transparent border-transparent hover:bg-white hover:border-gray-200'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${activeProject.currentVersionId === v.id ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-600'}`}>v{activeProject.history.length - i}</span>
                    <span className="text-[9px] text-gray-400">{new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-xs line-clamp-2 text-gray-600">{v.prompt}</p>
                </button>
              ))}
            </div>
          )}
          {sidebarTab === 'components' && (
            <div className="p-4 space-y-4">
              {UI_LIBRARY.map((comp, idx) => (
                <div key={idx} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:border-indigo-200 transition-all">
                  <h4 className="text-sm font-bold text-gray-900 mb-1">{comp.name}</h4>
                  <p className="text-[10px] text-gray-500 mb-3">{comp.description}</p>
                  <button onClick={() => insertCodeSnippet(comp.snippet, comp.name)} className="w-full py-2 bg-gray-50 text-indigo-600 text-[10px] font-bold rounded-lg border border-gray-100 hover:bg-indigo-600 hover:text-white transition-all">
                    Add Component
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-white">
          <form onSubmit={handleSend} className="relative">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Tell Gemini what to build..."
              disabled={status.isGenerating || status.isHealing}
              className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 pl-5 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all disabled:opacity-50"
            />
            <button type="submit" disabled={!promptInput.trim() || status.isGenerating || status.isHealing} className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-700 transition-all disabled:opacity-30">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
            </button>
          </form>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-gray-50/50">
        <div className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 z-10">
          <div className="flex items-center space-x-2">
            <button onClick={() => setView('preview')} className={`px-4 py-2 text-sm font-bold rounded-xl transition-all ${view === 'preview' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-400 hover:text-gray-700'}`}>Preview</button>
            <button onClick={() => setView('code')} className={`px-4 py-2 text-sm font-bold rounded-xl transition-all ${view === 'code' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-400 hover:text-gray-700'}`}>Code</button>
            <div className="h-6 w-px bg-gray-100 mx-2" />
            <button onClick={undo} disabled={!canUndo} className={`p-2 rounded-lg ${canUndo ? 'text-gray-600 hover:bg-gray-100' : 'text-gray-200'}`}><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg></button>
            <button onClick={redo} disabled={!canRedo} className={`p-2 rounded-lg ${canRedo ? 'text-gray-600 hover:bg-gray-100' : 'text-gray-200'}`}><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg></button>
          </div>

          <div className="flex items-center space-x-3">
             {status.isHealing && (
               <div className="flex items-center space-x-2 px-3 py-1.5 bg-purple-50 text-purple-700 text-[10px] font-black uppercase rounded-lg border border-purple-100">
                 <span className="animate-pulse">Healing Project...</span>
                 <button onClick={stopHealing} className="ml-1 p-0.5 hover:bg-purple-200 rounded text-purple-900 transition-colors">
                   <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
                 </button>
               </div>
             )}
             {isAutoSaving && (
               <div className="flex items-center px-3 py-1.5 bg-green-50 text-green-700 text-[10px] font-black uppercase rounded-lg border border-green-100">
                 Saved
               </div>
             )}
             <button onClick={exportComponent} className="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-bold rounded-xl hover:bg-gray-50 transition-all flex items-center space-x-2">
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
               <span className="hidden lg:inline">Export</span>
             </button>
             <button className="px-5 py-2 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 shadow-md">Publish</button>
          </div>
        </div>

        <div className="flex-1 p-6 flex flex-col items-center justify-center relative overflow-hidden">
          <div className={`w-full h-full transition-all duration-300 ${getDeviceWidth()} relative`}>
            {view === 'preview' ? <Preview code={currentCode} /> : <CodeViewer code={currentCode} />}
            
            {/* Self-Healing Error Overlay */}
            {previewError && (
              <div className="absolute inset-x-0 bottom-0 p-6 z-50">
                <div className="bg-white/80 backdrop-blur-md border border-red-100 shadow-2xl rounded-3xl p-6 animate-fade-in">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4">
                      <div className="w-10 h-10 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center shrink-0">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                      </div>
                      <div className="min-w-0">
                        <h5 className="text-sm font-bold text-gray-900 mb-1">Runtime Exception Detected</h5>
                        <p className="text-xs text-red-500 font-mono break-all line-clamp-2 mb-2 bg-red-50/50 p-2 rounded-lg">{previewError.message}</p>
                        
                        {!status.isHealing ? (
                          <div className="flex items-center space-x-4">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                              Auto-Fix in {healingTimer}s...
                            </span>
                            <button 
                              onClick={() => fixCurrentCodeError(previewError.message, previewError.stack)}
                              className="text-[10px] font-bold text-indigo-600 hover:underline uppercase"
                            >
                              Heal Now
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-3">
                            <div className="flex items-center space-x-2 text-purple-600 animate-pulse">
                              <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                              <span className="text-[10px] font-black uppercase tracking-widest">Applying AI Fix...</span>
                            </div>
                            <button 
                              onClick={stopHealing}
                              className="text-[10px] font-bold text-gray-400 hover:text-red-500 uppercase tracking-widest transition-colors"
                            >
                              Cancel Fix
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <button onClick={() => setPreviewError(null)} className="text-gray-400 hover:text-gray-600 p-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Device Switcher Footer */}
        <div className="h-14 bg-white border-t border-gray-100 flex items-center justify-center space-x-1">
          {['desktop', 'tablet', 'mobile'].map((d) => (
            <button 
              key={d} 
              onClick={() => setDevice(d as any)} 
              className={`p-2 rounded-lg transition-all ${device === d ? 'bg-indigo-50 text-indigo-600' : 'text-gray-400'}`}
            >
              {d === 'desktop' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>}
              {d === 'tablet' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>}
              {d === 'mobile' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Builder;
