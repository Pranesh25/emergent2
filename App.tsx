
import React, { useState } from 'react';
import { AppContextProvider, useAppContext } from './contexts/AppContext';
import LandingPage from './components/LandingPage';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import Builder from './components/Builder';

const AppContent: React.FC = () => {
  const { user, activeProject, login } = useAppContext();
  const [showAuth, setShowAuth] = useState(false);

  // Router logic
  if (!user) {
    if (showAuth) {
      return <Auth onLogin={login} />;
    }
    return <LandingPage onStart={() => setShowAuth(true)} />;
  }

  if (activeProject) {
    return <Builder />;
  }

  return <Dashboard />;
};

const App: React.FC = () => {
  return (
    <AppContextProvider>
      <AppContent />
    </AppContextProvider>
  );
};

export default App;
