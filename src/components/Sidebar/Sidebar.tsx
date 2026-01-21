import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { createPortfolio, getMyPortfolios, Portfolio } from '../../api/portfolioApi';
import { CreatePortfolioModal } from '../CreatePortfolioModal/CreatePortfolioModal';
import { usePortfolio } from '../../context/PortfolioContext';
import './Sidebar.scss';

export const Sidebar = () => {
  const { isLoggedIn } = useAuth();
  const { selectedPortfolioId, setSelectedPortfolioId } = usePortfolio();
  const location = useLocation();
  const navigate = useNavigate();

  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoggedIn) {
      loadPortfolios();
    }

    const handleRefresh = () => {
      loadPortfolios();
    };

    window.addEventListener('portfolio-deleted', handleRefresh);
    window.addEventListener('portfolio-updated', handleRefresh);
    
    return () => {
      window.removeEventListener('portfolio-deleted', handleRefresh);
      window.removeEventListener('portfolio-updated', handleRefresh);
    };
  }, [isLoggedIn]);

  const loadPortfolios = async () => {
    try {
      const data = await getMyPortfolios();
      setPortfolios(data);
    } catch (err) {
      console.error('Failed to load portfolios in Sidebar:', err);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  const portfolioMatch = location.pathname.match(/\/portfolio\/([^/]+)/);
  const currentPortfolioIdFromUrl = portfolioMatch ? portfolioMatch[1] : null;

  // Если в URL нет ID, но у нас есть список портфелей, берем первый для ссылок
  const effectivePortfolioId = currentPortfolioIdFromUrl || selectedPortfolioId || (portfolios.length > 0 ? portfolios[0].id : null);

  const dashboardLink = effectivePortfolioId ? `/portfolio/${effectivePortfolioId}` : '#';
  const analyticsLink = effectivePortfolioId ? `/portfolio/${effectivePortfolioId}/analytics` : '#';
  const transactionsLink = effectivePortfolioId ? `/portfolio/${effectivePortfolioId}/transactions` : '#';

  if (!isLoggedIn) return null;

  const handlePortfolioClick = (e: React.MouseEvent) => {
    if (!effectivePortfolioId) {
      e.preventDefault();
      setIsModalOpen(true);
    }
  };

  const handleCreatePortfolio = async (name: string) => {
    setIsCreating(true);
    setCreateError(null);
    try {
      const newPortfolio = await createPortfolio(name);
      setIsModalOpen(false);
      // Обновляем список портфелей после создания
      loadPortfolios();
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

  return (
    <>
      <aside className="Sidebar">
        <div className="Sidebar__header">
          <Link to="/" className="Sidebar__logo">
            <div className="Sidebar__logo-icon">SS</div>
            <span className="Sidebar__logo-text">StockScreener</span>
          </Link>
        </div>

        <nav className="Sidebar__nav">
          <div className="Sidebar__section">
            <div className="Sidebar__section-title">Screener</div>
            <ul className="Sidebar__list">
              <li>
                <Link to="/screener" className={`Sidebar__link ${isActive('/screener') ? 'Sidebar__link--active' : ''}`}>
                  <span>Search Tickers</span>
                </Link>
              </li>
            </ul>
          </div>

          <div className="Sidebar__section">
            <div className="Sidebar__section-title">Portfolio</div>
            <ul className="Sidebar__list">
              <li>
                <Link 
                  to={dashboardLink} 
                  onClick={handlePortfolioClick}
                  className={`Sidebar__link ${isActive(dashboardLink) && currentPortfolioIdFromUrl ? 'Sidebar__link--active' : ''}`}
                >
                  <span>Dashboard</span>
                </Link>
              </li>
              <li>
                <Link 
                  to={analyticsLink} 
                  onClick={handlePortfolioClick}
                  className={`Sidebar__link ${isActive(analyticsLink) && currentPortfolioIdFromUrl ? 'Sidebar__link--active' : ''}`}
                >
                  <span>Analytics</span>
                </Link>
              </li>
              <li>
                <Link 
                  to={transactionsLink} 
                  onClick={handlePortfolioClick}
                  className={`Sidebar__link ${isActive(transactionsLink) && currentPortfolioIdFromUrl ? 'Sidebar__link--active' : ''}`}
                >
                  <span>Transactions</span>
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </aside>

      <CreatePortfolioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreatePortfolio}
        isLoading={isCreating}
        error={createError}
      />
    </>
  );
};
