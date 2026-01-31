
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Message, AppVersion, Project, User, GenerationState } from '../types';
import { GeminiService } from '../services/geminiService';

interface AppContextType {
  user: User | null;
  projects: Project[];
  activeProject: Project | null;
  view: 'preview' | 'code';
  status: GenerationState & { isHealing?: boolean };
  login: (email: string) => void;
  logout: () => void;
  createProject: (name: string, description: string) => void;
  selectProject: (id: string | null) => void;
  deleteProject: (id: string) => void;
  setView: (view: 'preview' | 'code') => void;
  sendMessage: (prompt: string) => Promise<void>;
  rollbackToVersion: (versionId: string) => void;
  undo: () => void;
  redo: () => void;
  updateCurrentCode: (newCode: string, isManual?: boolean) => void;
  insertCodeSnippet: (snippet: string, description: string) => void;
  fixCurrentCodeError: (errorMsg: string, stack?: string) => Promise<void>;
  stopHealing: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);
const STORAGE_KEY = 'gemini_lovable_state_v2';

export const AppContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.user || null;
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.projects || [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [view, setView] = useState<'preview' | 'code'>('preview');
  const [status, setStatus] = useState<GenerationState & { isHealing?: boolean }>({ 
    isGenerating: false, 
    error: null, 
    isHealing: false 
  });
  
  const gemini = useRef(new GeminiService());
  const snapshotTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const currentHealingId = useRef<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, projects }));
  }, [user, projects]);

  const activeProject = projects.find(p => p.id === activeProjectId) || null;

  const login = (email: string) => {
    setUser({ id: Date.now().toString(), email, name: email.split('@')[0] });
  };

  const logout = () => {
    setUser(null);
    setActiveProjectId(null);
  };

  const createProject = (name: string, description: string) => {
    const newProject: Project = {
      id: Date.now().toString(),
      name,
      description,
      messages: [],
      history: [],
      lastUpdated: Date.now(),
      currentVersionId: null,
    };
    setProjects(prev => [newProject, ...prev]);
    setActiveProjectId(newProject.id);
  };

  const selectProject = (id: string | null) => {
    setActiveProjectId(id);
    setView('preview');
    setStatus({ isGenerating: false, error: null, isHealing: false });
    currentHealingId.current = null;
  };
  
  const deleteProject = (id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id));
    if (activeProjectId === id) setActiveProjectId(null);
  };

  const commitSnapshot = useCallback((code: string, prompt: string = 'Manual Edit') => {
    if (!activeProject) return;
    const newVersion: AppVersion = { id: Date.now().toString(), code, prompt, timestamp: Date.now() };
    setProjects(prev => prev.map(p => {
      if (p.id === activeProject.id) {
        const idx = p.history.findIndex(h => h.id === p.currentVersionId);
        const baseHistory = idx === -1 ? p.history : p.history.slice(0, idx + 1);
        if (baseHistory.length > 0 && baseHistory[baseHistory.length - 1].code === code) return p;
        return { ...p, history: [...baseHistory, newVersion], currentVersionId: newVersion.id, lastUpdated: Date.now() };
      }
      return p;
    }));
  }, [activeProject]);

  const updateCurrentCode = (newCode: string, isManual: boolean = false) => {
    if (!activeProject || !activeProject.currentVersionId) return;
    setProjects(prev => prev.map(p => {
      if (p.id === activeProjectId) {
        return {
          ...p,
          lastUpdated: Date.now(),
          history: p.history.map(v => v.id === activeProject.currentVersionId ? { ...v, code: newCode } : v)
        };
      }
      return p;
    }));

    if (isManual) {
      if (snapshotTimeoutRef.current) clearTimeout(snapshotTimeoutRef.current);
      snapshotTimeoutRef.current = setTimeout(() => commitSnapshot(newCode), 1500);
    }
  };

  const sendMessage = useCallback(async (prompt: string) => {
    if (!activeProject || status.isGenerating) return;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: prompt, timestamp: Date.now() };
    setStatus({ isGenerating: true, error: null, isHealing: false });
    setProjects(prev => prev.map(p => p.id === activeProject.id ? { ...p, messages: [...p.messages, userMsg] } : p));

    try {
      const currentCode = activeProject.history.find(h => h.id === activeProject.currentVersionId)?.code;
      const generatedCode = await gemini.current.generateCode(prompt, currentCode);
      const newVersion: AppVersion = { id: (Date.now() + 1).toString(), code: generatedCode, prompt, timestamp: Date.now() };
      const assistantMsg: Message = { id: (Date.now() + 2).toString(), role: 'assistant', content: "Updated your app based on: " + prompt, timestamp: Date.now() };

      setProjects(prev => prev.map(p => {
        if (p.id === activeProject.id) {
          const idx = p.history.findIndex(h => h.id === p.currentVersionId);
          const baseHistory = idx === -1 ? p.history : p.history.slice(0, idx + 1);
          return { ...p, messages: [...p.messages, assistantMsg], history: [...baseHistory, newVersion], currentVersionId: newVersion.id, lastUpdated: Date.now() };
        }
        return p;
      }));
      setStatus({ isGenerating: false, error: null, isHealing: false });
      setView('preview');
    } catch (err: any) { 
      setStatus({ isGenerating: false, error: err.message, isHealing: false }); 
    }
  }, [activeProject, status.isGenerating]);

  const fixCurrentCodeError = useCallback(async (errorMsg: string, stack?: string) => {
    if (!activeProject || status.isGenerating || status.isHealing) return;
    
    const currentCode = activeProject.history.find(h => h.id === activeProject.currentVersionId)?.code;
    if (!currentCode) return;

    const healingId = Date.now().toString();
    currentHealingId.current = healingId;
    setStatus(prev => ({ ...prev, isHealing: true, error: null }));

    try {
      const fixedCode = await gemini.current.fixCodeError(currentCode, errorMsg, stack);
      
      // Check if healing was stopped while waiting
      if (currentHealingId.current !== healingId) return;

      const newVersion: AppVersion = { 
        id: Date.now().toString(), 
        code: fixedCode, 
        prompt: `Self-Healing: Fixed runtime error`, 
        timestamp: Date.now() 
      };

      setProjects(prev => prev.map(p => {
        if (p.id === activeProject.id) {
          const idx = p.history.findIndex(h => h.id === p.currentVersionId);
          const baseHistory = idx === -1 ? p.history : p.history.slice(0, idx + 1);
          return { ...p, history: [...baseHistory, newVersion], currentVersionId: newVersion.id, lastUpdated: Date.now() };
        }
        return p;
      }));
    } catch (err: any) {
      console.error("Healing failed", err);
    } finally {
      if (currentHealingId.current === healingId) {
        setStatus(prev => ({ ...prev, isHealing: false }));
        currentHealingId.current = null;
      }
    }
  }, [activeProject, status.isGenerating, status.isHealing]);

  const stopHealing = useCallback(() => {
    currentHealingId.current = null;
    setStatus(prev => ({ ...prev, isHealing: false }));
  }, []);

  const rollbackToVersion = (versionId: string) => {
    setProjects(prev => prev.map(p => p.id === activeProjectId ? { ...p, currentVersionId: versionId } : p));
  };

  const undo = () => {
    if (!activeProject) return;
    const idx = activeProject.history.findIndex(h => h.id === activeProject.currentVersionId);
    if (idx > 0) rollbackToVersion(activeProject.history[idx - 1].id);
  };

  const redo = () => {
    if (!activeProject) return;
    const idx = activeProject.history.findIndex(h => h.id === activeProject.currentVersionId);
    if (idx < activeProject.history.length - 1) rollbackToVersion(activeProject.history[idx + 1].id);
  };

  const insertCodeSnippet = (snippet: string, description: string) => {
    const current = activeProject?.history.find(h => h.id === activeProject.currentVersionId);
    const code = current?.code || '';
    const newCode = code.includes('export default') ? code.replace('export default', `${snippet}\n\nexport default`) : code + `\n\n${snippet}`;
    commitSnapshot(newCode, `Inserted ${description}`);
  };

  const idx = activeProject?.history.findIndex(h => h.id === activeProject.currentVersionId) ?? -1;
  const canUndo = idx > 0;
  const canRedo = activeProject ? idx < activeProject.history.length - 1 : false;

  return (
    <AppContext.Provider value={{ 
      user, projects, activeProject, view, status, login, logout, createProject, selectProject, 
      deleteProject, setView, sendMessage, rollbackToVersion, undo, redo, 
      updateCurrentCode, insertCodeSnippet, fixCurrentCodeError, stopHealing, canUndo, canRedo 
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppContextProvider');
  return context;
};
