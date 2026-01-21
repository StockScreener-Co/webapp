import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { 
  getPortfolioTransactions, 
  TransactionDto, 
  deleteTransaction, 
  deleteTransactions, 
  updateTransaction 
} from '../../api/portfolioApi';
import './TransactionsPage.scss';

interface EditingState {
  id: string;
  tradeDate: string;
  price: number;
  quantity: number;
}

export const TransactionsPage = () => {
  const { id: portfolioId } = useParams<{ id: string }>();
  const [transactions, setTransactions] = useState<TransactionDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingRow, setEditingRow] = useState<EditingState | null>(null);

  const loadTransactions = useCallback(async () => {
    if (!portfolioId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getPortfolioTransactions(portfolioId);
      // Сортируем транзакции по дате (новые сверху)
      const sorted = [...data].sort((a, b) => 
        new Date(b.tradeDate).getTime() - new Date(a.tradeDate).getTime()
      );
      setTransactions(sorted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transactions');
    } finally {
      setIsLoading(false);
    }
  }, [portfolioId]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(transactions.map(tx => tx.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectRow = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleDeleteSingle = async (id: string) => {
    if (!portfolioId || !window.confirm('Are you sure you want to delete this transaction?')) return;
    try {
      await deleteTransaction(portfolioId, id);
      setTransactions(prev => prev.filter(tx => tx.id !== id));
      const newSelected = new Set(selectedIds);
      newSelected.delete(id);
      setSelectedIds(newSelected);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete transaction');
    }
  };

  const handleDeleteSelected = async () => {
    if (!portfolioId || selectedIds.size === 0 || !window.confirm(`Are you sure you want to delete ${selectedIds.size} transactions?`)) return;
    try {
      const idsArray = Array.from(selectedIds);
      await deleteTransactions(portfolioId, idsArray);
      setTransactions(prev => prev.filter(tx => !selectedIds.has(tx.id)));
      setSelectedIds(new Set());
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete transactions');
    }
  };

  const startEditing = (tx: TransactionDto) => {
    setEditingRow({
      id: tx.id,
      tradeDate: tx.tradeDate,
      price: tx.price,
      quantity: tx.quantity
    });
  };

  const cancelEditing = () => {
    setEditingRow(null);
  };

  const handleSaveEdit = async () => {
    if (!portfolioId || !editingRow) return;
    try {
      await updateTransaction(portfolioId, editingRow.id, {
        tradeDate: editingRow.tradeDate,
        price: editingRow.price,
        quantity: editingRow.quantity
      });
      setTransactions(prev => prev.map(tx => 
        tx.id === editingRow.id 
          ? { ...tx, tradeDate: editingRow.tradeDate, price: editingRow.price, quantity: editingRow.quantity } 
          : tx
      ));
      setEditingRow(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update transaction');
    }
  };

  return (
    <main className="TransactionsPage" key={portfolioId}>
      <div className="container">
        <header className="TransactionsPage__header">
          <div className="TransactionsPage__header-left">
            <h1 className="TransactionsPage__title">Transactions</h1>
            <p className="TransactionsPage__subtitle">History of all your trades in this portfolio</p>
          </div>
          {selectedIds.size > 0 && (
            <button 
              className="TransactionsPage__delete-btn"
              onClick={handleDeleteSelected}
            >
              Delete Selected ({selectedIds.size})
            </button>
          )}
        </header>

        {isLoading ? (
          <div className="TransactionsPage__status">Loading transactions...</div>
        ) : error ? (
          <div className="TransactionsPage__status TransactionsPage__status--error">{error}</div>
        ) : transactions.length === 0 ? (
          <div className="TransactionsPage__status">No transactions found for this portfolio.</div>
        ) : (
          <div className="TransactionsPage__card">
            <div className="TransactionsPage__table-container">
              <table className="TransactionsPage__table">
                <thead>
                  <tr>
                    <th className="TransactionsPage__col-check">
                      <input 
                        type="checkbox" 
                        onChange={handleSelectAll}
                        checked={selectedIds.size === transactions.length && transactions.length > 0}
                      />
                    </th>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th className="TransactionsPage__col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => {
                    const isEditing = editingRow?.id === tx.id;
                    return (
                      <tr key={tx.id} className={selectedIds.has(tx.id) ? 'TransactionsPage__row--selected' : ''}>
                        <td className="TransactionsPage__col-check">
                          <input 
                            type="checkbox" 
                            checked={selectedIds.has(tx.id)}
                            onChange={() => handleSelectRow(tx.id)}
                          />
                        </td>
                        <td>
                          {isEditing ? (
                            <input 
                              type="date" 
                              className="TransactionsPage__edit-input"
                              value={editingRow.tradeDate}
                              onChange={e => setEditingRow({...editingRow, tradeDate: e.target.value})}
                            />
                          ) : formatDate(tx.tradeDate)}
                        </td>
                        <td>
                          <span className={`TransactionsPage__type TransactionsPage__type--${tx.operationType.toLowerCase()}`}>
                            {tx.operationType}
                          </span>
                        </td>
                        <td>
                          {isEditing ? (
                            <input 
                              type="number" 
                              className="TransactionsPage__edit-input"
                              value={editingRow.quantity}
                              onChange={e => setEditingRow({...editingRow, quantity: Number(e.target.value)})}
                            />
                          ) : tx.quantity}
                        </td>
                        <td>
                          {isEditing ? (
                            <div className="TransactionsPage__price-edit">
                              <span>$</span>
                              <input 
                                type="number" 
                                className="TransactionsPage__edit-input"
                                value={editingRow.price}
                                onChange={e => setEditingRow({...editingRow, price: Number(e.target.value)})}
                              />
                            </div>
                          ) : `$${formatCurrency(tx.price)}`}
                        </td>
                        <td className="TransactionsPage__col-actions">
                          {isEditing ? (
                            <div className="TransactionsPage__action-group">
                              <button className="TransactionsPage__action-btn TransactionsPage__action-btn--save" onClick={handleSaveEdit} title="Save">
                                ✓
                              </button>
                              <button className="TransactionsPage__action-btn TransactionsPage__action-btn--cancel" onClick={cancelEditing} title="Cancel">
                                ✕
                              </button>
                            </div>
                          ) : (
                            <div className="TransactionsPage__action-group">
                              <button className="TransactionsPage__action-btn" onClick={() => startEditing(tx)} title="Edit">
                                ✎
                              </button>
                              <button className="TransactionsPage__action-btn TransactionsPage__action-btn--delete" onClick={() => handleDeleteSingle(tx.id)} title="Delete">
                                🗑
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
