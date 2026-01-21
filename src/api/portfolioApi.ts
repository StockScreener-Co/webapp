import { apiFetch } from './apiClient';
import { invalidateSearchCache } from './instrumentApi';

export interface CreatePortfolioRequest {
  name: string;
}

export interface Portfolio {
  id?: number;
  name: string;
}

export interface TransactionRequestDto {
  instrumentId: string; // UUID
  tradeDate: string; // ISO date (YYYY-MM-DD)
  price: number;
  operationType: string;
  quantity: number;
}

export interface AssetDto {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  averagePrice: number;
  costBasis: number;
  currentPrice: number;
  currentValue: number;
  dividendPerShare: number;
  dividendsTotal: number;
  dividendYieldRate: number;
  dividendYieldOnCostRate: number;
  totalProfit: number;
  totalProfitRate: number;
  dailyProfit: number;
  dailyProfitRate: number;
}

export interface PortfolioDetailsDto {
  id: string;
  name: string;
  assets: AssetDto[];
}

export interface TransactionDto {
  id: string;
  quantity: number;
  price: number;
  tradeDate: string;
  operationType: 'BUY' | 'SELL';
}

export interface UpdateTransactionRequest {
  tradeDate?: string;
  price?: number;
  quantity?: number;
}

export const getPortfolioTransactions = async (portfolioId: string): Promise<TransactionDto[]> => {
  const response = await apiFetch(`/portfolios/${portfolioId}/transactions`, {
    method: 'GET',
  });

  return response.json();
};

export const deleteTransactions = async (portfolioId: string, transactionIds: string[]): Promise<void> => {
  await apiFetch(`/portfolios/${portfolioId}/transactions`, {
    method: 'DELETE',
    body: JSON.stringify(transactionIds),
  });
};

export const deleteTransaction = async (portfolioId: string, transactionId: string): Promise<void> => {
  await apiFetch(`/portfolios/${portfolioId}/transaction/${transactionId}`, {
    method: 'DELETE',
  });
};

export const updateTransaction = async (
  portfolioId: string,
  transactionId: string,
  payload: UpdateTransactionRequest
): Promise<void> => {
  await apiFetch(`/portfolios/${portfolioId}/transaction/${transactionId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
};

export const createPortfolio = async (name: string): Promise<Portfolio> => {
  const response = await apiFetch('/portfolios', {
    method: 'POST',
    body: JSON.stringify({ name } as CreatePortfolioRequest),
  });

  return response.json();
};

export const createTransaction = async (
  portfolioId: string,
  payload: TransactionRequestDto,
): Promise<void> => {
  try {
    await apiFetch(`/portfolios/${portfolioId}/transactions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (error: any) {
    // Если ошибка связана с невалидным instrumentId (404 или "not found"),
    // инвалидируем кеш поиска, так как ID мог быть получен из устаревшего кеша
    const errorMessage = error?.message?.toLowerCase() || '';
    if (
      errorMessage.includes('404') ||
      errorMessage.includes('not found') ||
      errorMessage.includes('instrument') ||
      errorMessage.includes('entity')
    ) {
      invalidateSearchCache();
    }
    throw error;
  }
};

export const getPortfolioDetails = async (id: string): Promise<PortfolioDetailsDto> => {
  const response = await apiFetch(`/portfolios/${id}`, {
    method: 'GET',
  });

  return response.json();
};

export const getMyPortfolios = async (): Promise<Portfolio[]> => {
  const response = await apiFetch('/portfolios/my', {
    method: 'GET',
  });

  return response.json();
};

export const deleteAsset = async (portfolioId: string, assetId: string): Promise<void> => {
  await apiFetch(`/portfolios/${portfolioId}/asset/${assetId}`, {
    method: 'DELETE',
  });
};

export const updatePortfolio = async (id: string, name: string): Promise<Portfolio> => {
  const response = await apiFetch(`/portfolios/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name } as CreatePortfolioRequest),
  });

  return response.json();
};

export const deletePortfolio = async (id: string): Promise<void> => {
  await apiFetch(`/portfolios/${id}`, {
    method: 'DELETE',
  });
};

