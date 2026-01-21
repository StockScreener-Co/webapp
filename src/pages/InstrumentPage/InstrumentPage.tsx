import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getInstrument, Instrument } from '../../api/instrumentApi';
import './InstrumentPage.scss';

export const InstrumentPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [instrument, setInstrument] = useState<Instrument | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadInstrument = async () => {
      if (!id) return;
      
      setIsLoading(true);
      setError(null);
      try {
        const data = await getInstrument(id);
        setInstrument(data);
      } catch (err) {
        console.error('Failed to load instrument:', err);
        setError('Failed to load instrument details. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    loadInstrument();
  }, [id]);

  if (isLoading) {
    return (
      <div className="InstrumentPage InstrumentPage--loading">
        <div className="InstrumentPage__spinner"></div>
        <p>Loading instrument data...</p>
      </div>
    );
  }

  if (error || !instrument) {
    return (
      <div className="InstrumentPage InstrumentPage--error">
        <div className="InstrumentPage__error-card">
          <h2>Error</h2>
          <p>{error || 'Instrument not found'}</p>
          <button className="InstrumentPage__back-btn" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="InstrumentPage">
      <header className="InstrumentPage__header">
        <div className="InstrumentPage__header-main">
          <div className="InstrumentPage__symbol-badge">{instrument.symbol}</div>
          <div className="InstrumentPage__title-group">
            <h1 className="InstrumentPage__name">{instrument.name}</h1>
            <p className="InstrumentPage__meta">{instrument.symbol} • Stock • USD</p>
          </div>
        </div>
        <div className="InstrumentPage__actions">
          <button className="InstrumentPage__action-btn InstrumentPage__action-btn--primary">
            Trade
          </button>
          <button className="InstrumentPage__action-btn">
            Add to Watchlist
          </button>
        </div>
      </header>

      <div className="InstrumentPage__content">
        <div className="InstrumentPage__main-stats">
          <div className="InstrumentPage__stat-card">
            <span className="InstrumentPage__stat-label">Price</span>
            <span className="InstrumentPage__stat-value">$182.41</span>
            <span className="InstrumentPage__stat-change InstrumentPage__stat-change--positive">
              +$2.34 (1.30%)
            </span>
          </div>
          <div className="InstrumentPage__stat-card">
            <span className="InstrumentPage__stat-label">Market Cap</span>
            <span className="InstrumentPage__stat-value">2.84T</span>
          </div>
          <div className="InstrumentPage__stat-card">
            <span className="InstrumentPage__stat-label">P/E Ratio</span>
            <span className="InstrumentPage__stat-value">28.54</span>
          </div>
          <div className="InstrumentPage__stat-card">
            <span className="InstrumentPage__stat-label">Volume</span>
            <span className="InstrumentPage__stat-value">52.4M</span>
          </div>
        </div>

        <div className="InstrumentPage__grid">
          <div className="InstrumentPage__chart-section">
            <div className="InstrumentPage__card">
              <div className="InstrumentPage__card-header">
                <h3 className="InstrumentPage__card-title">Price History</h3>
                <div className="InstrumentPage__chart-periods">
                  <button className="InstrumentPage__period-btn">1D</button>
                  <button className="InstrumentPage__period-btn">1W</button>
                  <button className="InstrumentPage__period-btn InstrumentPage__period-btn--active">1M</button>
                  <button className="InstrumentPage__period-btn">1Y</button>
                  <button className="InstrumentPage__period-btn">ALL</button>
                </div>
              </div>
              <div className="InstrumentPage__chart-placeholder">
                {/* Здесь в будущем будет график */}
                <div className="InstrumentPage__chart-line"></div>
              </div>
            </div>
          </div>

          <div className="InstrumentPage__info-section">
            <div className="InstrumentPage__card">
              <h3 className="InstrumentPage__card-title">About {instrument.name}</h3>
              <p className="InstrumentPage__description">
                {instrument.name} ({instrument.symbol}) is a leading technology company specializing in consumer electronics, software, and online services. Headquartered in Cupertino, California, it is one of the world's most valuable companies.
              </p>
              <div className="InstrumentPage__info-grid">
                <div className="InstrumentPage__info-item">
                  <span className="InstrumentPage__info-label">Sector</span>
                  <span className="InstrumentPage__info-value">Technology</span>
                </div>
                <div className="InstrumentPage__info-item">
                  <span className="InstrumentPage__info-label">Industry</span>
                  <span className="InstrumentPage__info-value">Consumer Electronics</span>
                </div>
                <div className="InstrumentPage__info-item">
                  <span className="InstrumentPage__info-label">CEO</span>
                  <span className="InstrumentPage__info-value">Tim Cook</span>
                </div>
                <div className="InstrumentPage__info-item">
                  <span className="InstrumentPage__info-label">Employees</span>
                  <span className="InstrumentPage__info-value">164,000</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
