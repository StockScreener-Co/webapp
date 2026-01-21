import { apiFetch } from './apiClient';

export interface Instrument {
  id: string; // UUID
  symbol: string;
  name: string;
}

/**
 * Инвалидирует кеш поиска инструментов
 * Очищает все кешированные результаты поиска из sessionStorage
 * Экспортируется для использования в других модулях при обработке ошибок
 */
export const invalidateSearchCache = () => {
  const keysToRemove: string[] = [];
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    if (key && key.startsWith('search_')) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach(key => sessionStorage.removeItem(key));
};

export const searchInstruments = async (query: string, limit: number = 10): Promise<Instrument[]> => {
  if (!query?.trim()) return [];

  const cacheKey = `search_${query}_${limit}`;
  const cacheTimestampKey = `search_${query}_${limit}_timestamp`;
  const CACHE_TTL_MS = 5 * 60 * 1000; // 5 минут

  // Проверяем кеш с учетом TTL
  const cached = sessionStorage.getItem(cacheKey);
  const cachedTimestamp = sessionStorage.getItem(cacheTimestampKey);
  
  if (cached && cachedTimestamp) {
    const timestamp = parseInt(cachedTimestamp, 10);
    const now = Date.now();
    
    // Если кеш еще актуален, возвращаем его
    if (now - timestamp < CACHE_TTL_MS) {
      return JSON.parse(cached);
    } else {
      // Удаляем устаревший кеш
      sessionStorage.removeItem(cacheKey);
      sessionStorage.removeItem(cacheTimestampKey);
    }
  }

  const response = await apiFetch(`/instruments/search?query=${encodeURIComponent(query)}&limit=${limit}`, {
    method: 'GET',
  });

  const data = await response.json();
  
  // Сохраняем в кеш с timestamp
  sessionStorage.setItem(cacheKey, JSON.stringify(data));
  sessionStorage.setItem(cacheTimestampKey, Date.now().toString());
  
  return data;
};

export const getInstrument = async (id: string): Promise<Instrument> => {
  try {
    const response = await apiFetch(`/instruments/${id}`, {
      method: 'GET',
    });

    return response.json();
  } catch (error: any) {
    // Если инструмент не найден (404), инвалидируем кеш поиска
    // так как ID мог быть получен из устаревшего кеша
    if (error?.message?.includes('404') || error?.message?.includes('not found')) {
      invalidateSearchCache();
    }
    throw error;
  }
};

export const getInstrumentPrice = async (instrumentId: string, date: string): Promise<number> => {
  try {
    const response = await apiFetch(`/instruments/${instrumentId}/price?date=${encodeURIComponent(date)}`, {
      method: 'GET',
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    // Если инструмент не найден (404), инвалидируем кеш поиска
    // так как ID мог быть получен из устаревшего кеша
    if (error?.message?.includes('404') || error?.message?.includes('not found')) {
      invalidateSearchCache();
    }
    throw error;
  }
};

export const getInstrumentCurrentPrice = async (instrumentId: string): Promise<number> => {
  try {
    const response = await apiFetch(`/instruments/${instrumentId}/price/now`, {
      method: 'GET',
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    // Если инструмент не найден (404), инвалидируем кеш поиска
    // так как ID мог быть получен из устаревшего кеша
    if (error?.message?.includes('404') || error?.message?.includes('not found')) {
      invalidateSearchCache();
    }
    throw error;
  }
};
