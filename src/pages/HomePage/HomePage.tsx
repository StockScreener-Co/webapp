import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMyPortfolios, createPortfolio, Portfolio } from '../../api/portfolioApi';
import { searchInstruments, Instrument } from '../../api/instrumentApi';
import { CreatePortfolioModal } from '../../components/CreatePortfolioModal/CreatePortfolioModal';
import { LoginForm } from '../../components/LoginForm/LoginForm';
import './HomePage.scss';

export const HomePage = () => {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<'left' | 'right' | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Instrument[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchTerm.trim().length >= 1) {
        setIsSearching(true);
        try {
          const results = await searchInstruments(searchTerm, 5);
          setSearchResults(results);
          setShowSuggestions(true);
        } catch (err) {
          console.error('Search error:', err);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
        setShowSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (isLoggedIn) {
      loadPortfolios();
    } else {
      setIsLoading(false);
    }
  }, [isLoggedIn]);

  const loadPortfolios = async () => {
    setIsLoading(true);
    try {
      const data = await getMyPortfolios();
      setPortfolios(data);
    } catch (err) {
      console.error('Error loading portfolios:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePortfolio = async (name: string) => {
    setIsCreating(true);
    setCreateError(null);
    try {
      const newPortfolio = await createPortfolio(name);
      setIsModalOpen(false);
      navigate(`/portfolio/${newPortfolio.id}`);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create portfolio');
    } finally {
      setIsCreating(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      handleSelectInstrument(searchResults[0].id);
    }
  };

  const handleSelectInstrument = (id: string) => {
    navigate(`/instrument/${id}`);
    setShowSuggestions(false);
  };

  if (isLoggedIn && isLoading) {
    return (
      <main className="HomePage">
        <div style={{ padding: '2rem', textAlign: 'center', width: '100%' }}>Loading...</div>
      </main>
    );
  }

  return (
    <main className="HomePage">
      <div className={`HomePage__split ${activePanel ? `HomePage__split--${activePanel}` : ''}`}>
        <div 
          className="HomePage__panel HomePage__panel--left"
          onMouseEnter={() => setActivePanel('left')}
          onMouseLeave={() => setActivePanel(null)}
        >
          <div className="HomePage__panel-content">
            <h2 className="HomePage__panel-title">Portfolio Tracking</h2>
            <p className="HomePage__panel-description">
              Manage your investments, track performance, and analyze your holdings in one place.
            </p>
            {isLoggedIn ? (
              <button 
                className="HomePage__btn"
                onClick={() => setIsModalOpen(true)}
              >
                + Create Portfolio
              </button>
            ) : (
              <div className="HomePage__auth-prompt">
                <p>Sign in to start managing your portfolios</p>
                <button className="HomePage__btn" onClick={() => navigate('/login')}>Login</button>
              </div>
            )}
          </div>
        </div>

        <div 
          className="HomePage__panel HomePage__panel--right"
          onMouseEnter={() => setActivePanel('right')}
          onMouseLeave={() => setActivePanel(null)}
        >
          <div className="HomePage__panel-content">
            <h2 className="HomePage__panel-title">Market Screener</h2>
            <p className="HomePage__panel-description">
              Discover new opportunities with our advanced stock and crypto screener.
            </p>
            <div className="HomePage__search-container" ref={searchRef}>
              <form onSubmit={handleSearch} className="HomePage__search-form">
                <div className="HomePage__search-input-group">
                  <input 
                    type="text" 
                    placeholder="Search ticker (e.g. AAPL, BTC)..." 
                    className="HomePage__search-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => searchTerm.trim() && setShowSuggestions(true)}
                    autoComplete="off"
                  />
                  {isSearching && <div className="HomePage__loading-spinner" />}
                  
                  {showSuggestions && searchResults.length > 0 && (
                    <div className="HomePage__suggestions">
                      {searchResults.map((instrument) => (
                        <div 
                          key={instrument.id} 
                          className="HomePage__suggestion-item"
                          onClick={() => handleSelectInstrument(instrument.id)}
                        >
                          <span className="HomePage__suggestion-symbol">{instrument.symbol}</span>
                          <span className="HomePage__suggestion-name">{instrument.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button type="submit" className="HomePage__btn">Explore Screener</button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <CreatePortfolioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreatePortfolio}
        isLoading={isCreating}
        error={createError}
      />
    </main>
  );
};
