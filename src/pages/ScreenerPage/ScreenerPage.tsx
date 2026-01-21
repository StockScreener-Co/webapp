import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getInstrument, Instrument } from '../../api/instrumentApi';
import { getMostUpdatedNews, NewsDto } from '../../api/newsApi';
import './ScreenerPage.scss';

export const ScreenerPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const instrumentId = searchParams.get('instrumentId');
  const [selectedInstrument, setSelectedInstrument] = useState<Instrument | null>(null);
  const [news, setNews] = useState<NewsDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isNewsLoading, setIsNewsLoading] = useState(false);

  useEffect(() => {
    const loadInstrument = async () => {
      if (instrumentId) {
        setIsLoading(true);
        try {
          const data = await getInstrument(instrumentId);
          setSelectedInstrument(data);
        } catch (err) {
          console.error('Failed to load instrument:', err);
        } finally {
          setIsLoading(false);
        }
      }
    };

    loadInstrument();
  }, [instrumentId]);

  useEffect(() => {
    const loadNews = async () => {
      setIsNewsLoading(true);
      try {
        const data = await getMostUpdatedNews();
        setNews(data);
      } catch (err) {
        console.error('Failed to load news:', err);
      } finally {
        setIsNewsLoading(false);
      }
    };

    loadNews();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="ScreenerPage">
      <div className="ScreenerPage__header">
        <h1 className="ScreenerPage__title">Screener</h1>
        <p className="ScreenerPage__subtitle">Search and filter tickers to find your next investment.</p>
      </div>
      
      <div className="ScreenerPage__content">
        <div className="ScreenerPage__search-card">
          <div className="ScreenerPage__search-box">
            <input 
              type="text" 
              placeholder="Search by ticker or company name..." 
              className="ScreenerPage__input"
              defaultValue={selectedInstrument?.symbol || ''}
            />
            <button className="ScreenerPage__search-btn">Search</button>
          </div>
        </div>

        {selectedInstrument && (
          <div 
            className="ScreenerPage__instrument-details" 
            onClick={() => navigate(`/instrument/${selectedInstrument.id}`)}
            style={{ cursor: 'pointer' }}
          >
            <h2>{selectedInstrument.symbol} - {selectedInstrument.name}</h2>
            <div className="ScreenerPage__placeholder-info">
              Click to view detailed info for {selectedInstrument.symbol}.
            </div>
          </div>
        )}

        <div className="ScreenerPage__placeholder-grid">
          <div className="ScreenerPage__card">
            <div className="ScreenerPage__card-title">Hot News</div>
            <div className="ScreenerPage__news-list">
              {isNewsLoading ? (
                [1, 2, 3].map(i => (
                  <div key={i} className="ScreenerPage__news-skeleton"></div>
                ))
              ) : (
                news.map(item => (
                  <a 
                    key={item.id} 
                    href={item.url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="ScreenerPage__news-item"
                  >
                    {item.image && (
                      <div className="ScreenerPage__news-image">
                        <img src={item.image} alt={item.headline} />
                      </div>
                    )}
                    <div className="ScreenerPage__news-info">
                      <div className="ScreenerPage__news-headline">{item.headline}</div>
                      <div className="ScreenerPage__news-meta">
                        <span>{item.source}</span>
                        <span>•</span>
                        <span>{formatDate(item.datetime)}</span>
                      </div>
                    </div>
                  </a>
                ))
              )}
            </div>
          </div>
          <div className="ScreenerPage__card">
            <div className="ScreenerPage__card-title">Trending Tickers</div>
            <div className="ScreenerPage__placeholder-list">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="ScreenerPage__placeholder-item"></div>
              ))}
            </div>
          </div>
          <div className="ScreenerPage__card">
            <div className="ScreenerPage__card-title">Top Gainers</div>
            <div className="ScreenerPage__placeholder-list">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="ScreenerPage__placeholder-item"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
