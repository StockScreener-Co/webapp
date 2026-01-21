import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import './PortfolioPage.scss';
import { AddTransactionModal, AddTransactionForm } from '../../components/AddTransactionModal/AddTransactionModal';
import { ConfirmationModal } from '../../components/ConfirmationModal/ConfirmationModal';
import { createTransaction, getPortfolioDetails, PortfolioDetailsDto, deleteAsset, updatePortfolio, deletePortfolio } from '../../api/portfolioApi';
import { usePriceWebSocket } from '../../hooks/usePriceWebSocket';

export const PortfolioPage = () => {
  const { id: portfolioId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isTxLoading, setIsTxLoading] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [txSuccess, setTxSuccess] = useState<string | null>(null);

  const [portfolioDetails, setPortfolioDetails] = useState<PortfolioDetailsDto | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const symbols = useMemo(() => {
    return (portfolioDetails?.assets || []).map(a => a.symbol);
  }, [portfolioDetails]);

  const livePrices = usePriceWebSocket(symbols);

  const updatedAssets = useMemo(() => {
    if (!portfolioDetails?.assets) return [];
    return portfolioDetails.assets.map(asset => {
      const livePrice = livePrices[asset.symbol];
      if (livePrice !== undefined && livePrice !== asset.currentPrice) {
        const quantity = asset.quantity || 0;
        const currentValue = livePrice * quantity;
        const totalProfit = currentValue - (asset.costBasis || 0);
        const totalProfitRate = asset.costBasis ? (totalProfit / asset.costBasis) : 0;
        
        return {
          ...asset,
          currentPrice: livePrice,
          currentValue: currentValue,
          totalProfit: totalProfit,
          totalProfitRate: totalProfitRate
        };
      }
      return asset;
    });
  }, [portfolioDetails?.assets, livePrices]);

  const [activeAssetMenu, setActiveAssetMenu] = useState<string | null>(null);
  const [assetToDelete, setAssetToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingPortfolio, setIsDeletingPortfolio] = useState(false);

  const editInputRef = useRef<HTMLInputElement>(null);

  const loadPortfolioDetails = useCallback(async () => {
    if (!portfolioId) return;

    setIsLoadingDetails(true);
    setDetailsError(null);
    try {
      const data = await getPortfolioDetails(portfolioId);
      setPortfolioDetails(data);
      setNewName(data.name);
    } catch (err) {
      setDetailsError(err instanceof Error ? err.message : 'Failed to load portfolio details');
    } finally {
      setIsLoadingDetails(false);
    }
  }, [portfolioId]);

  useEffect(() => {
    loadPortfolioDetails();
  }, [loadPortfolioDetails]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeAssetMenu && !(event.target as Element).closest('.PortfolioPage__action-container')) {
        setActiveAssetMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeAssetMenu]);

  useEffect(() => {
    if (isEditingName && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [isEditingName]);

  useEffect(() => {
    if (txSuccess) {
      const timer = setTimeout(() => {
        setTxSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [txSuccess]);

  const openTxModal = () => {
    setTxError(null);
    setTxSuccess(null);
    setIsTxModalOpen(true);
  };

  const closeTxModal = () => {
    if (isTxLoading) return;
    setIsTxModalOpen(false);
  };

  const toggleAssetMenu = (assetId: string) => {
    setActiveAssetMenu(activeAssetMenu === assetId ? null : assetId);
  };

  const handleDeleteAsset = async () => {
    if (!portfolioId || !assetToDelete) return;

    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteAsset(portfolioId, assetToDelete);
      setAssetToDelete(null);
      loadPortfolioDetails();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete asset');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRename = async () => {
    if (!portfolioId || !newName.trim() || newName === portfolioDetails?.name) {
      setIsEditingName(false);
      setNewName(portfolioDetails?.name || '');
      return;
    }

    setIsUpdatingName(true);
    try {
      await updatePortfolio(portfolioId, newName.trim());
      setIsEditingName(false);
      window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { id: portfolioId, name: newName.trim() } }));
      loadPortfolioDetails();
    } catch (err) {
      console.error('Failed to update portfolio name:', err);
      setNewName(portfolioDetails?.name || '');
      setIsEditingName(false);
    } finally {
      setIsUpdatingName(false);
    }
  };

  const handleDeletePortfolio = async () => {
    if (!portfolioId) return;

    setIsDeletingPortfolio(true);
    try {
      await deletePortfolio(portfolioId);
      setIsDeleteModalOpen(false);
      window.dispatchEvent(new CustomEvent('portfolio-deleted', { detail: { id: portfolioId } }));
      navigate('/');
    } catch (err) {
      console.error('Failed to delete portfolio:', err);
    } finally {
      setIsDeletingPortfolio(false);
    }
  };

  const handleSubmitTransaction = async (form: AddTransactionForm) => {
    if (!portfolioId) {
      setTxError('Portfolio ID is missing.');
      return;
    }

    setIsTxLoading(true);
    setTxError(null);
    setTxSuccess(null);

    try {
      const payload = {
        instrumentId: form.instrumentId.trim(),
        tradeDate: form.tradeDate,
        price: Number(form.price),
        operationType: form.operationType,
        quantity: Number(form.quantity),
      };

      console.log('Submitting transaction:', payload);

      await createTransaction(portfolioId, payload);

      setTxSuccess('Transaction created successfully');
      setIsTxModalOpen(false);
      // Перезапрашиваем данные портфеля после создания транзакции
      loadPortfolioDetails();
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Failed to create transaction');
    } finally {
      setIsTxLoading(false);
    }
  };

  if (isLoadingDetails && !portfolioDetails) {
    return (
      <main className="PortfolioPage">
        <div className="container">
          <div style={{ padding: '2rem', textAlign: 'center' }}>Loading portfolio details...</div>
        </div>
      </main>
    );
  }

  if (detailsError && !portfolioDetails) {
    return (
      <main className="PortfolioPage">
        <div className="container">
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--error-color)' }}>
            Error: {detailsError}
          </div>
        </div>
      </main>
    );
  }

  const formatCurrency = (value: number | null | undefined) => {
    if (value === null || value === undefined) return 'Loading...';
    return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatPercent = (value: number | null | undefined) => {
    if (value === null || value === undefined) return 'Loading...';
    return (value * 100).toFixed(2) + '%';
  };

  const totalNetWorth = updatedAssets.reduce((sum, asset) => sum + (asset.currentValue ?? 0), 0);
  const totalCostBasis = updatedAssets.reduce((sum, asset) => sum + (asset.costBasis ?? 0), 0);
  const totalProfit = updatedAssets.reduce((sum, asset) => sum + (asset.totalProfit ?? 0), 0);
  const totalProfitRate = totalCostBasis > 0 ? (totalProfit / totalCostBasis) : 0;

  return (
    <main className="PortfolioPage" key={portfolioId}>
      {/* Portfolio Header Section */}
      <section className="PortfolioPage__header">
        <div className="container">
          <div className="PortfolioPage__header-content">
            <div className="PortfolioPage__header-main">
              <div className="PortfolioPage__title-group">
                {isEditingName ? (
                  <input
                    ref={editInputRef}
                    className="PortfolioPage__title-input"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onBlur={handleRename}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRename();
                      if (e.key === 'Escape') {
                        setIsEditingName(false);
                        setNewName(portfolioDetails?.name || '');
                      }
                    }}
                    disabled={isUpdatingName}
                  />
                ) : (
                  <>
                    <h1 className="PortfolioPage__title">{portfolioDetails?.name || 'Portfolio'}</h1>
                    <div className="PortfolioPage__header-actions">
                      <button 
                        className="PortfolioPage__header-action-btn"
                        onClick={() => setIsEditingName(true)}
                        title="Edit portfolio name"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                      </button>
                      <button 
                        className="PortfolioPage__header-action-btn PortfolioPage__header-action-btn--delete"
                        onClick={() => setIsDeleteModalOpen(true)}
                        title="Delete portfolio"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </>
                )}
              </div>
              <button className="PortfolioPage__add-transaction-btn" onClick={openTxModal}>
                Add Transaction
              </button>
            </div>
            <div className="PortfolioPage__subtitle">
              <span className="PortfolioPage__holdings-count">
                {portfolioDetails?.assets?.length || 0} assets
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="PortfolioPage__stats">
        <div className="container">
          <div className="PortfolioPage__stats-grid">
            <div className="PortfolioPage__stat-card">
              <p className="PortfolioPage__stat-label">Net Worth</p>
              <p className="PortfolioPage__stat-value">${formatCurrency(totalNetWorth)}</p>
              <p className="PortfolioPage__stat-description">Holdings Value</p>
            </div>

            <div className="PortfolioPage__stat-card">
              <p className="PortfolioPage__stat-label">Day Change</p>
              <div className="PortfolioPage__stat-change-row">
                <p className="PortfolioPage__stat-value">---</p>
                <span className="PortfolioPage__stat-badge">0.00%</span>
              </div>
            </div>

            <div className="PortfolioPage__stat-card">
              <p className="PortfolioPage__stat-label">Total Profit/Loss</p>
              <div className="PortfolioPage__stat-change-row">
                <p className={`PortfolioPage__stat-value ${totalProfit >= 0 ? 'PortfolioPage__stat-value--positive' : 'PortfolioPage__stat-value--negative'}`}>
                  {totalProfit >= 0 ? '+' : ''}${formatCurrency(totalProfit)}
                </p>
                <span className={`PortfolioPage__stat-percent ${totalProfitRate >= 0 ? 'PortfolioPage__stat-percent--positive' : 'PortfolioPage__stat-percent--negative'}`}>
                  {totalProfitRate >= 0 ? '+' : ''}{formatPercent(totalProfitRate)}
                </span>
              </div>
            </div>

            <div className="PortfolioPage__stat-card">
              <p className="PortfolioPage__stat-label">Total Dividends</p>
              <div className="PortfolioPage__stat-change-row">
                <p className="PortfolioPage__stat-value">
                  ${formatCurrency(updatedAssets.reduce((sum, asset) => sum + (asset.dividendsTotal ?? 0), 0))}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Holdings Section */}
      <section className="PortfolioPage__holdings">
        <div className="container">
          <div className="PortfolioPage__holdings-card">
            <div className="PortfolioPage__holdings-header">
              <div className="PortfolioPage__holdings-title-group">
                <h3 className="PortfolioPage__holdings-title">Holdings</h3>
              </div>
              <input
                type="text"
                placeholder="Filter ticker..."
                className="PortfolioPage__filter-input"
              />
            </div>

            <div className="PortfolioPage__table-wrapper">
              <table className="PortfolioPage__table">
                <thead>
                  <tr>
                    <th>Ticker</th>
                    <th className="PortfolioPage__table-right">Price</th>
                    <th className="PortfolioPage__table-right">Qty</th>
                    <th className="PortfolioPage__table-right">Avg Cost</th>
                    <th className="PortfolioPage__table-right">Total Value / Cost Basis</th>
                    <th className="PortfolioPage__table-right">Dividend yield</th>
                    <th className="PortfolioPage__table-right">Total Return</th>
                    <th className="PortfolioPage__table-right">Today</th>
                    <th className="PortfolioPage__table-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {updatedAssets.map((asset) => (
                    <tr key={asset.id}>
                      <td>
                        <div className="PortfolioPage__ticker-cell">
                          <div className="PortfolioPage__ticker-icon">{asset.symbol.slice(0, 2).toUpperCase()}</div>
                          <div>
                            <a href="#" className="PortfolioPage__ticker-link">{asset.symbol}</a>
                            <div className="PortfolioPage__ticker-name">{asset.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="PortfolioPage__table-right">
                        <span className="PortfolioPage__table-price">${formatCurrency(asset.currentPrice)}</span>
                        {/* <span className="PortfolioPage__table-change PortfolioPage__table-change--positive">+1.32%</span> */}
                      </td>
                      <td className="PortfolioPage__table-right">{asset.quantity}</td>
                      <td className="PortfolioPage__table-right">${formatCurrency(asset.averagePrice)}</td>
                      <td className="PortfolioPage__table-right PortfolioPage__table-value">
                        <div>${formatCurrency((asset.currentPrice || 0) * asset.quantity)}</div>
                        <div className="PortfolioPage__table-cost-basis">${formatCurrency(asset.costBasis)}</div>
                      </td>
                      <td className="PortfolioPage__table-right">
                        <div className="PortfolioPage__table-yield">
                          {formatPercent(asset.dividendYieldRate)}
                        </div>
                        <span className="PortfolioPage__table-yield-on-cost">
                          {formatPercent(asset.dividendYieldOnCostRate)}
                        </span>
                      </td>
                      <td className="PortfolioPage__table-right">
                        <div className={`PortfolioPage__table-return ${asset.totalProfit >= 0 ? 'PortfolioPage__table-return--positive' : 'PortfolioPage__table-return--negative'}`}>
                          {asset.totalProfit >= 0 ? '+' : ''}${formatCurrency(asset.totalProfit)}
                        </div>
                        <span className={`PortfolioPage__table-badge ${asset.totalProfitRate >= 0 ? 'PortfolioPage__table-badge--positive' : 'PortfolioPage__table-badge--negative'}`}>
                          {asset.totalProfitRate >= 0 ? '+' : ''}{formatPercent(asset.totalProfitRate)}
                        </span>
                      </td>
                      <td className="PortfolioPage__table-right">
                        <div className={`PortfolioPage__table-return ${asset.dailyProfit >= 0 ? 'PortfolioPage__table-return--positive' : 'PortfolioPage__table-return--negative'}`}>
                          {asset.dailyProfit >= 0 ? '+' : ''}${formatCurrency(asset.dailyProfit)}
                        </div>
                        <span className={`PortfolioPage__table-badge ${asset.dailyProfitRate >= 0 ? 'PortfolioPage__table-badge--positive' : 'PortfolioPage__table-badge--negative'}`}>
                          {asset.dailyProfitRate >= 0 ? '+' : ''}{formatPercent(asset.dailyProfitRate)}
                        </span>
                      </td>
                      <td className="PortfolioPage__table-center">
                        <div className="PortfolioPage__action-container">
                          <button
                            className="PortfolioPage__action-btn"
                            onClick={() => toggleAssetMenu(asset.id)}
                          >
                            •••
                          </button>
                          {activeAssetMenu === asset.id && (
                            <div className="PortfolioPage__dropdown">
                              <button
                                className="PortfolioPage__dropdown-item"
                                onClick={() => {
                                  openTxModal();
                                  setActiveAssetMenu(null);
                                }}
                              >
                                Add transaction
                              </button>
                              <button
                                className="PortfolioPage__dropdown-item"
                                onClick={() => {
                                  console.log('Edit asset', asset.id);
                                  setActiveAssetMenu(null);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                className="PortfolioPage__dropdown-item PortfolioPage__dropdown-item--danger"
                                onClick={() => {
                                  setAssetToDelete(asset.id);
                                  setActiveAssetMenu(null);
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {updatedAssets.length === 0 && (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '2rem' }}>
                        No holdings yet. Add a transaction to see your assets.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="PortfolioPage__holdings-footer">
              <span>Showing {updatedAssets.length} holdings</span>
              <div className="PortfolioPage__pagination">
                <button className="PortfolioPage__pagination-btn" disabled>Previous</button>
                <button className="PortfolioPage__pagination-btn" disabled>Next</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {txSuccess && (
        <div className="PortfolioPage__toast PortfolioPage__toast--success">
          {txSuccess}
        </div>
      )}
      {txError && (
        <div className="PortfolioPage__toast PortfolioPage__toast--error">
          {txError}
        </div>
      )}

      {deleteError && (
        <div className="PortfolioPage__toast PortfolioPage__toast--error">
          {deleteError}
        </div>
      )}

      <AddTransactionModal
        isOpen={isTxModalOpen}
        onClose={closeTxModal}
        onSubmit={handleSubmitTransaction}
        isLoading={isTxLoading}
        error={txError}
      />

      <ConfirmationModal
        isOpen={!!assetToDelete}
        onClose={() => setAssetToDelete(null)}
        onConfirm={handleDeleteAsset}
        title="Delete Position"
        message="Are you sure you want to delete this position? This action cannot be undone."
        confirmText="Delete"
        isLoading={isDeleting}
        isDanger={true}
      />

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeletePortfolio}
        title="Delete Portfolio"
        message={`Are you sure you want to delete the portfolio "${portfolioDetails?.name}"? This action cannot be undone and all data within this portfolio will be permanently removed.`}
        confirmText="Delete Portfolio"
        isDanger={true}
        isLoading={isDeletingPortfolio}
      />
    </main>
  );
};

