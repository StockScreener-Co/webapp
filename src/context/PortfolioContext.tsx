import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation, matchPath } from 'react-router-dom';

interface PortfolioContextType {
  selectedPortfolioId: string | null;
  setSelectedPortfolioId: (id: string | null) => void;
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedPortfolioId, setSelectedPortfolioIdState] = useState<string | null>(() => {
    return localStorage.getItem('lastPortfolioId');
  });

  const location = useLocation();

  // Синхронизируем ID из URL с контекстом
  useEffect(() => {
    const match = matchPath({ path: '/portfolio/:id/*' }, location.pathname);
    if (match?.params.id) {
      const id = match.params.id;
      setSelectedPortfolioIdState(id);
      localStorage.setItem('lastPortfolioId', id);
    }
  }, [location.pathname]);

  const setSelectedPortfolioId = (id: string | null) => {
    setSelectedPortfolioIdState(id);
    if (id) {
      localStorage.setItem('lastPortfolioId', id);
    } else {
      localStorage.removeItem('lastPortfolioId');
    }
  };

  return (
    <PortfolioContext.Provider value={{ selectedPortfolioId, setSelectedPortfolioId }}>
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (context === undefined) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
};
