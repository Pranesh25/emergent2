
import React, { useState } from 'react';
import { useAppContext } from '../contexts/AppContext';

const PRETTIER_URL = "https://esm.sh/prettier@3.3.3/standalone";
const PRETTIER_TS_URL = "https://esm.sh/prettier@3.3.3/plugins/typescript";
const PRETTIER_ESTREE_URL = "https://esm.sh/prettier@3.3.3/plugins/estree";

interface CodeViewerProps {
  code: string;
}

const CodeViewer: React.FC<CodeViewerProps> = ({ code }) => {
  const { updateCurrentCode, undo, redo, canUndo, canRedo } = useAppContext();
  const [isFormatting, setIsFormatting] = useState(false);

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateCurrentCode(e.target.value, true);
  };

  const formatCode = async () => {
    if (isFormatting) return;
    setIsFormatting(true);
    try {
      const [prettier, prettierTs, prettierEstree] = await Promise.all([
        import(PRETTIER_URL),
        import(PRETTIER_TS_URL),
        import(PRETTIER_ESTREE_URL)
      ]);
      const formatted = await prettier.format(code, {
        parser: "typescript",
        plugins: [prettierTs.default || prettierTs, prettierEstree.default || prettierEstree],
        semi: true,
        singleQuote: false,
        trailingComma: "es5",
        printWidth: 80,
      });
      updateCurrentCode(formatted, true);
    } catch (error) {
      console.error("Formatting error:", error);
    } finally {
      setIsFormatting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      const newValue = code.substring(0, start) + "  " + code.substring(end);
      updateCurrentCode(newValue, true);
      setTimeout(() => { if (e.currentTarget) e.currentTarget.selectionStart = e.currentTarget.selectionEnd = start + 2; }, 0);
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'y') { e.preventDefault(); redo(); }
  };

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 rounded-xl shadow-2xl flex flex-col relative overflow-hidden border border-slate-800">
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center space-x-4">
          <div className="flex space-x-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/50"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/50"></div>
          </div>
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">App.tsx</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex bg-slate-800 rounded-lg p-0.5">
            <button onClick={undo} disabled={!canUndo} className={`p-1.5 rounded transition-all ${canUndo ? 'text-slate-300 hover:bg-slate-700 hover:text-white' : 'text-slate-700 cursor-not-allowed'}`} title="Undo Edit">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
            </button>
            <button onClick={redo} disabled={!canRedo} className={`p-1.5 rounded transition-all ${canRedo ? 'text-slate-300 hover:bg-slate-700 hover:text-white' : 'text-slate-700 cursor-not-allowed'}`} title="Redo Edit">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
            </button>
          </div>
          <button onClick={formatCode} disabled={isFormatting} className="text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all disabled:opacity-50 flex items-center space-x-1.5 shadow-lg shadow-indigo-900/20">
            {isFormatting ? <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> : <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>}
            <span>{isFormatting ? '...' : 'Format'}</span>
          </button>
        </div>
      </div>
      <div className="flex-1 relative overflow-hidden bg-slate-950">
        <textarea
          value={code}
          onChange={handleCodeChange}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          className="w-full h-full bg-transparent p-6 font-mono text-sm resize-none outline-none leading-relaxed overflow-auto scrollbar-hide text-indigo-100/90 focus:text-white transition-colors selection:bg-indigo-500/30"
          placeholder="// Your code will appear here..."
        />
        <div className="absolute left-0 top-0 bottom-0 w-10 bg-slate-900/20 border-r border-slate-800/30 flex flex-col items-center pt-6 space-y-px pointer-events-none select-none opacity-20">
           {Array.from({length: 100}).map((_, i) => <span key={i} className="text-[9px] font-mono text-slate-500">{i + 1}</span>)}
        </div>
      </div>
    </div>
  );
};

export default CodeViewer;
