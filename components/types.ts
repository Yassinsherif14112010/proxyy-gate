export type ActiveView = 'proxy' | 'history' | 'options';

export interface HistoryEntry {
  id: string;
  url: string;
  host: string;
  title: string;
  visitedAt: string;
}
