import { apiFetch } from './apiClient';

export interface NewsDto {
  id: string;
  datetime: string;
  headline: string;
  source: string;
  url: string;
  image: string;
}

export const getMostUpdatedNews = async (): Promise<NewsDto[]> => {
  const response = await apiFetch('/news/most-updated', {
    method: 'GET',
  });

  return response.json();
};
