export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface Asset {
  id: string;
  name: string;
  ticker: string;
  price: number;
  change24h: number;
  risk: RiskLevel;
  category: 'Stock' | 'Agri-Pool' | 'Energy' | 'Bond';
  description: string;
  impact: string;
  sparkline: { value: number }[];
}

export interface InvestmentPool {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  participants: number;
  risk: RiskLevel;
  image: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  duration: string;
  reward: number;
  image: string;
  category: 'Basics' | 'Advanced' | 'Risk';
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  time: string;
  image: string;
  summary?: string;
  impactTicker?: string;
}

export interface SecuritySettings {
  twoFactor: boolean;
  biometric: boolean;
  privacyMode: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  uid: string;
  balance: number;
  sandboxBalance: number;
  isSandbox: boolean;
  passedQuiz: boolean;
  language: 'EN' | 'RW' | 'FR';
  holdings: Record<string, number>;
  securitySettings: SecuritySettings;
}

export interface DirectoryUser {
  id: string;
  name: string;
  username: string;
  uid: string;
  isOnline: boolean;
  connections: number;
}

export interface TransactionRecord {
  id: string;
  type: 'Buy' | 'Sell' | 'Transfer' | 'PoolJoin' | 'MarketTick';
  userId: string;
  userName: string;
  targetUserId?: string;
  targetUserName?: string;
  assetId?: string;
  assetTicker?: string;
  assetName?: string;
  amountRwf: number;
  units?: number;
  priceAtExecution?: number;
  poolId?: string;
  poolName?: string;
  note?: string;
  createdAt: string;
}

export interface DatabaseSnapshot {
  assets: Asset[];
  pools: InvestmentPool[];
  news: NewsItem[];
  transactions: TransactionRecord[];
  directory: DirectoryUser[];
  tickCount: number;
  lastUpdatedAt: string;
}
