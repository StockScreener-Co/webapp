import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, matchPath } from 'react-router-dom';
import { getMyPortfolios, Portfolio, createPortfolio } from '../../api/portfolioApi';
import { CreatePortfolioModal } from '../CreatePortfolioModal/CreatePortfolioModal';
import { usePortfolio } from '../../context/PortfolioContext';
import './PortfolioDropdown.scss';

export const PortfolioDropdown = () => {
  const { selectedPortfolioId, setSelectedPortfolioId } = usePortfolio();
  const [isOpen, setIsOpen] = useState(false);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  
  const match = matchPath({ path: '/portfolio/:id/*' }, location.pathname);
  const currentPortfolioId = match?.params.id;

  const loadPortfolios = async () => {
    try {
      const data = await getMyPortfolios();
      setPortfolios(data);
    } catch (err) {
      console.error('Error loading portfolios:', err);
    }
  };

  useEffect(() => {
    loadPortfolios();

    const handleRefresh = () => {
      loadPortfolios();
    };

    window.addEventListener('portfolio-deleted', handleRefresh);
    window.addEventListener('portfolio-updated', handleRefresh);
    return () => {
      window.removeEventListener('portfolio-deleted', handleRefresh);
      window.removeEventListener('portfolio-updated', handleRefresh);
    };
  }, []);

  useEffect(() => {
    const isExcludedPath = location.pathname === '/' || location.pathname === '/screener' || location.pathname.includes('/transactions');
    if (!isExcludedPath && !currentPortfolioId && portfolios.length > 0) {
      if (portfolios.length === 1) {
        navigate(`/portfolio/${portfolios[0].id}`, { replace: true });
      } else if (selectedPortfolioId && portfolios.some(p => p.id?.toString() === selectedPortfolioId)) {
        navigate(`/portfolio/${selectedPortfolioId}`, { replace: true });
      }
    }
  }, [portfolios, currentPortfolioId, navigate, location.pathname, selectedPortfolioId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = () => setIsOpen(!isOpen);

  const handleSelectPortfolio = (portfolioId: string | number | undefined) => {
    const match = matchPath({ path: '/portfolio/:id/*' }, location.pathname);

    if (portfolioId) {
      const idStr = portfolioId.toString();
      setSelectedPortfolioId(idStr);
      
      if (match) {
        const subpath = match.params['*'] || '';
        const newPath = subpath ? `/portfolio/${idStr}/${subpath}` : `/portfolio/${idStr}`;
        if (newPath !== location.pathname) {
          navigate(newPath, { replace: true });
        }
      }
      setIsOpen(false);
    } else {
      setSelectedPortfolioId(null);
      if (match) {
        navigate('/', { replace: true });
      }
      setIsOpen(false);
    }
  };

  const handleCreateClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsModalOpen(true);
    setCreateError(null);
  };

  const handleSubmitPortfolio = async (name: string) => {
    setIsCreating(true);
    setCreateError(null);
    try {
      const newPortfolio = await createPortfolio(name);
      setIsModalOpen(false);
      setIsOpen(false);
      await loadPortfolios();
      if (newPortfolio.id) {
        setSelectedPortfolioId(newPortfolio.id.toString());
        navigate(`/portfolio/${newPortfolio.id}`);
      }
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create portfolio');
    } finally {
      setIsCreating(false);
    }
  };

  const currentPortfolio = portfolios.find(p => p.id?.toString() === currentPortfolioId);
  const effectiveId = currentPortfolioId || selectedPortfolioId;
  const activePortfolio = portfolios.find(p => p.id?.toString() === effectiveId);

  const getLabel = () => {
    if (activePortfolio) return activePortfolio.name;
    
    if (portfolios.length === 0) return 'Create Portfolio';
    
    return 'All Portfolios';
  };

  return (
    <div className="PortfolioDropdown" ref={dropdownRef}>
      <button className="PortfolioDropdown__trigger" onClick={toggleDropdown}>
        <span className="PortfolioDropdown__label">
          {getLabel()}
        </span>
        <svg 
          className={`PortfolioDropdown__arrow ${isOpen ? 'PortfolioDropdown__arrow--open' : ''}`}
          width="16" 
          height="16" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      {isOpen && (
        <div className="PortfolioDropdown__menu">
          <div className="PortfolioDropdown__list">
            {portfolios.length > 0 && (
              <>
                <button
                  className={`PortfolioDropdown__item ${!effectiveId ? 'PortfolioDropdown__item--active' : ''}`}
                  onClick={() => handleSelectPortfolio(undefined)}
                >
                  All Portfolios
                </button>
                <div className="PortfolioDropdown__divider" />
              </>
            )}
            {portfolios.length > 0 && portfolios.map((portfolio) => (
              <button
                key={portfolio.id}
                className={`PortfolioDropdown__item ${portfolio.id?.toString() === effectiveId ? 'PortfolioDropdown__item--active' : ''}`}
                onClick={() => handleSelectPortfolio(portfolio.id)}
              >
                {portfolio.name}
              </button>
            ))}
            {portfolios.length === 0 && (
              <div className="PortfolioDropdown__empty">No portfolios found</div>
            )}
          </div>
          
          <button 
            className="PortfolioDropdown__create-btn"
            onClick={handleCreateClick}
          >
            <span className="PortfolioDropdown__create-plus">+</span>
            Create Portfolio
          </button>
        </div>
      )}

      <CreatePortfolioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitPortfolio}
        isLoading={isCreating}
        error={createError}
      />
    </div>
  );
};
