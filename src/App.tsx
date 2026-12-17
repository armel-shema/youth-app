import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  EyeOff,
  Globe,
  Newspaper,
  Pencil,
  PlayCircle,
  PlusCircle,
  Radio,
  Rocket,
  Search,
  Send,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Sprout,
  TrendingDown,
  TrendingUp,
  User,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { cn } from './lib/utils.ts';
import {
  MOCK_ASSETS,
  MOCK_COURSES,
  MOCK_NEWS,
  MOCK_NOTIFICATIONS,
  MOCK_POOLS,
} from './constants.ts';
import type {
  Asset,
  DatabaseSnapshot,
  InvestmentPool,
  NewsItem,
  RiskLevel,
  UserProfile,
} from './types.ts';
import {
  BuyAssetModal,
  JoinPoolModal,
  SellAssetModal,
  SendTransferModal,
} from './components/TradeModals.tsx';
import { LiveRoomView } from './components/LiveRoom.tsx';

type ActiveTab = 'wallet' | 'market' | 'news' | 'community' | 'account';
type CurrentPage =
  | 'dashboard'
  | 'live-room'
  | 'agri'
  | 'energy'
  | 'academy'
  | 'notifications'
  | 'account-info'
  | 'gift-cards'
  | 'payment-methods'
  | 'preferences'
  | 'security-privacy'
  | 'account-name'
  | 'verifications'
  | 'account-addresses'
  | 'history'
  | 'registration-info';

interface LiveNotification {
  id: string;
  title: string;
  description: string;
  date: string;
  type: 'success' | 'wallet' | 'alert';
}

const Sparkline = ({ data, color }: { data: { value: number }[]; color: string }) => (
  <div className="h-9 w-20">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

const TickerTape = ({ assets }: { assets: Asset[] }) => {
  const tickerAssets = [...assets, ...assets];
  return (
    <div className="fixed bottom-[62px] left-0 right-0 bg-midnight-light/95 backdrop-blur border-t border-white/5 h-9 flex items-center overflow-hidden z-40">
      <div className="animate-ticker whitespace-nowrap flex items-center">
        {tickerAssets.map((asset, i) => (
          <div key={`${asset.id}-${i}`} className="flex items-center gap-3 px-6 border-r border-white/5">
            <span className="text-[11px] font-bold text-gray-400">{asset.ticker}</span>
            <span className="text-xs font-mono font-medium">RWF {asset.price.toLocaleString()}</span>
            <span
              className={cn(
                'text-[11px] font-medium flex items-center gap-0.5',
                asset.change24h >= 0 ? 'text-success' : 'text-danger'
              )}
            >
              {asset.change24h >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {Math.abs(asset.change24h)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const RiskShield = ({ level }: { level: RiskLevel }) => {
  const config = {
    Low: { icon: Shield, color: 'text-success', bg: 'bg-success/10', label: 'Low Risk' },
    Medium: { icon: TrendingUp, color: 'text-warning', bg: 'bg-warning/10', label: 'Growth' },
    High: { icon: Rocket, color: 'text-danger', bg: 'bg-danger/10', label: 'High Risk' },
  };
  const { icon: Icon, color, bg, label } = config[level];
  return (
    <div className={cn('flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium', bg, color)}>
      <Icon size={14} />
      {label}
    </div>
  );
};

const QuizModal = ({
  isOpen,
  onClose,
  onPass,
}: {
  isOpen: boolean;
  onClose: () => void;
  onPass: () => void;
}) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);

  const questions = [
    {
      q: "What does 'Market Volatility' mean?",
      options: ['Prices stay the same', 'Prices change rapidly and unpredictably', 'The market is closed'],
      correct: 1,
    },
    {
      q: "If an investment is 'High Risk', what is true?",
      options: ['You are guaranteed to make money', 'You could lose some or all of your money', 'It is safer than a bank deposit'],
      correct: 1,
    },
    {
      q: 'What should you do before investing in a high-risk asset?',
      options: ['Invest all your savings', 'Only invest what you can afford to lose', 'Borrow money to invest more'],
      correct: 1,
    },
  ];

  const handleAnswer = (idx: number) => {
    const newAnswers = [...answers, idx];
    setAnswers(newAnswers);
    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      const correctCount = newAnswers.filter((ans, i) => ans === questions[i].correct).length;
      if (correctCount === questions.length) {
        setStep(0);
        setAnswers([]);
        setFailed(false);
        onPass();
      } else {
        setFailed(true);
      }
    }
  };

  const resetAndClose = () => {
    setStep(0);
    setAnswers([]);
    setFailed(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="glass-card max-w-md w-full border border-white/10">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <BookOpen className="text-warning" />
            Risk Shield Quiz
          </h3>
          <button onClick={resetAndClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {failed ? (
          <div className="space-y-4">
            <p className="text-sm text-danger">
              You missed some questions. Please review the materials and try again!
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setStep(0);
                  setAnswers([]);
                  setFailed(false);
                }}
                className="btn-primary flex-1"
              >
                Try Again
              </button>
              <button onClick={resetAndClose} className="btn-secondary flex-1">
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-400 mb-6">
              Pass this quiz to unlock High-Risk investments like Tech Startups and Energy Pools.
            </p>
            <div className="space-y-4">
              <div className="text-sm font-medium text-success mb-2">
                Question {step + 1} of {questions.length}
              </div>
              <div className="text-lg font-medium mb-4">{questions[step].q}</div>
              <div className="grid gap-3">
                {questions[step].options.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => handleAnswer(i)}
                    className="btn-secondary text-left w-full hover:border-success/50"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const NewsPage = ({
  news,
  isSimulating,
  onSimulate,
}: {
  news: NewsItem[];
  isSimulating: boolean;
  onSimulate: () => void;
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Market News</h2>
          <p className="text-xs text-gray-400">Live CMA &amp; RSE updates synced across testers</p>
        </div>
        <button
          onClick={onSimulate}
          disabled={isSimulating}
          className="btn-primary py-2 px-3.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
        >
          <Sparkles size={14} className={isSimulating ? 'animate-spin' : ''} />
          {isSimulating ? 'Generating...' : 'AI Market Pulse'}
        </button>
      </div>

      <div className="space-y-4">
        {news.map((item) => (
          <div
            key={item.id}
            className="glass-card flex gap-4 p-3.5 hover:bg-white/5 transition-colors border border-white/5"
          >
            <div className="w-24 h-24 shrink-0 rounded-lg overflow-hidden">
              <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex flex-col justify-between py-0.5 flex-1">
              <div>
                <h4 className="font-bold text-sm leading-tight mb-1">{item.title}</h4>
                <p className="text-xs text-gray-400">{item.source}</p>
                {item.summary && (
                  <p className="text-xs text-gray-500 mt-1.5 line-clamp-2">{item.summary}</p>
                )}
              </div>
              <span className="text-[10px] text-brand font-medium mt-1">{item.time}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const AccountInfoPage = ({
  user,
  onBack,
  onNavigate,
  onLogout,
  onNotify,
}: {
  user: UserProfile;
  onBack: () => void;
  onNavigate: (page: CurrentPage) => void;
  onLogout: () => void;
  onNotify: (msg: string) => void;
}) => {
  const initials =
    user.name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase())
      .slice(0, 2)
      .join('') || 'U';

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full">
          <ArrowLeft size={24} />
        </button>
        <h2 className="text-lg font-bold">Account Info</h2>
        <div className="w-10" />
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-indigo-500/40 flex items-center justify-center text-3xl font-bold text-indigo-200 border-2 border-indigo-500/20">
            {initials}
          </div>
          <button
            onClick={() => onNavigate('account-name')}
            className="absolute bottom-0 right-0 w-8 h-8 bg-white rounded-full flex items-center justify-center text-midnight shadow-lg border-2 border-midnight"
          >
            <Pencil size={14} />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="glass-card space-y-0 p-0 overflow-hidden">
          <div
            onClick={() => onNavigate('account-name')}
            className="flex items-center justify-between p-4 border-b border-white/5 hover:bg-white/5 cursor-pointer"
          >
            <span className="text-sm text-gray-400">Account Name</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-300">{user.name}</span>
              <ChevronRight size={16} className="text-gray-600" />
            </div>
          </div>
          <div
            onClick={() => onNavigate('verifications')}
            className="flex items-center justify-between p-4 border-b border-white/5 hover:bg-white/5 cursor-pointer"
          >
            <span className="text-sm text-gray-400">Verifications</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-success">Verified</span>
              <ChevronRight size={16} className="text-gray-600" />
            </div>
          </div>
          <div
            onClick={() => onNavigate('account-addresses')}
            className="flex items-center justify-between p-4 border-b border-white/5 hover:bg-white/5 cursor-pointer"
          >
            <span className="text-sm text-gray-400">Account Addresses</span>
            <ChevronRight size={16} className="text-gray-600" />
          </div>
          <div
            onClick={() => onNavigate('history')}
            className="flex items-center justify-between p-4 hover:bg-white/5 cursor-pointer"
          >
            <span className="text-sm text-gray-400">History</span>
            <ChevronRight size={16} className="text-gray-600" />
          </div>
        </div>

        <div className="glass-card space-y-0 p-0 overflow-hidden">
          <div
            onClick={() => {
              navigator.clipboard?.writeText(user.uid);
              onNotify('UID copied to clipboard');
            }}
            className="flex items-center justify-between p-4 border-b border-white/5 hover:bg-white/5 cursor-pointer"
          >
            <span className="text-sm text-gray-400">UID</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">{user.uid}</span>
              <Copy size={16} className="text-gray-600" />
            </div>
          </div>
          <div
            onClick={() => onNavigate('registration-info')}
            className="flex items-center justify-between p-4 hover:bg-white/5 cursor-pointer"
          >
            <span className="text-sm text-gray-400">Registration Info</span>
            <EyeOff size={16} className="text-gray-600" />
          </div>
        </div>
      </div>

      <button
        onClick={onLogout}
        className="w-full py-4 text-center text-gray-400 font-bold hover:text-white transition-colors mt-8"
      >
        Log Out
      </button>
    </div>
  );
};

const AcademyPage = () => (
  <div className="space-y-8">
    <div>
      <h2 className="text-3xl font-bold">Academy</h2>
      <p className="text-gray-400">Learn the skills to become a master investor in Rwanda.</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {MOCK_COURSES.map((course) => (
        <div key={course.id} className="glass-card overflow-hidden flex flex-col p-0">
          <div className="h-40 w-full relative">
            <img
              src={course.image}
              alt={course.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute top-3 left-3 bg-midnight/80 backdrop-blur px-2 py-1 rounded text-[10px] font-bold uppercase text-success">
              {course.category}
            </div>
          </div>
          <div className="p-6 space-y-4 flex-1 flex flex-col">
            <h4 className="text-xl font-bold">{course.title}</h4>
            <p className="text-sm text-gray-400 flex-1">{course.description}</p>
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1 text-gray-400">
                <Clock size={14} /> {course.duration}
              </div>
              <div className="flex items-center gap-1 text-success font-bold">
                <Award size={14} /> +{course.reward} RWF
              </div>
            </div>
            <button className="btn-primary w-full flex items-center justify-center gap-2">
              <PlayCircle size={18} /> Start Course
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const CategoryPage = ({
  category,
  icon: Icon,
  color,
  assets: allAssets,
  pools: allPools,
  onSelectAsset,
  onJoinPool,
}: {
  category: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  assets: Asset[];
  pools: InvestmentPool[];
  onSelectAsset: (asset: Asset) => void;
  onJoinPool: (pool: InvestmentPool) => void;
}) => {
  const assets = allAssets.filter(
    (a) => a.category === category || (category === 'Agri' && a.category === 'Agri-Pool')
  );
  const pools = allPools.filter(
    (p) =>
      (category === 'Agri' && p.name.includes('Potato')) ||
      (category === 'Energy' && p.name.includes('Solar'))
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className={cn('p-4 rounded-2xl', color)}>
          <Icon size={32} className="text-midnight" />
        </div>
        <div>
          <h2 className="text-3xl font-bold">{category} Investments</h2>
          <p className="text-gray-400">Direct impact projects in Rwanda's {category.toLowerCase()} sector.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-bold">Available Assets</h3>
          <div className="grid gap-4">
            {assets.map((asset) => (
              <div
                key={asset.id}
                onClick={() => onSelectAsset(asset)}
                className="glass-card flex items-center justify-between cursor-pointer hover:bg-white/5"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-midnight-light flex items-center justify-center font-bold text-success border border-white/5">
                    {asset.ticker[0]}
                  </div>
                  <div>
                    <div className="font-bold flex items-center gap-2">
                      {asset.name}
                      <RiskShield level={asset.risk} />
                    </div>
                    <div className="text-xs text-gray-400">
                      {asset.ticker} • {asset.category}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold">RWF {asset.price.toLocaleString()}</div>
                  <div className={cn('text-xs font-medium', asset.change24h >= 0 ? 'text-success' : 'text-danger')}>
                    {asset.change24h >= 0 ? '+' : ''}
                    {asset.change24h}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-xl font-bold">Active Squads</h3>
          {pools.map((pool) => {
            const pct = Math.min(100, Math.round((pool.currentAmount / pool.targetAmount) * 100));
            return (
              <div key={pool.id} className="glass-card space-y-4 border border-white/5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold">{pool.name}</h4>
                  <span className="text-xs text-gray-400">{pool.participants} members</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">
                      RWF {pool.currentAmount.toLocaleString()} / {pool.targetAmount.toLocaleString()}
                    </span>
                    <span className="text-white font-bold">{pct}%</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-success transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <button onClick={() => onJoinPool(pool)} className="btn-secondary w-full text-sm">
                  Join Squad
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

const INITIAL_SNAPSHOT: DatabaseSnapshot = {
  assets: MOCK_ASSETS,
  pools: MOCK_POOLS,
  news: MOCK_NEWS,
  transactions: [],
  directory: [],
  tickCount: 0,
  lastUpdatedAt: new Date().toISOString(),
};

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [snapshot, setSnapshot] = useState<DatabaseSnapshot>(INITIAL_SNAPSHOT);
  const [wsConnected, setWsConnected] = useState(false);

  // Login form state
  const [loginInput, setLoginInput] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<ActiveTab>('wallet');
  const [currentPage, setCurrentPage] = useState<CurrentPage>('dashboard');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [sendRecipientId, setSendRecipientId] = useState<string | null>(null);
  const [selectedPool, setSelectedPool] = useState<InvestmentPool | null>(null);
  const [isPoolModalOpen, setIsPoolModalOpen] = useState(false);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [marketFilter, setMarketFilter] = useState<'All' | 'Top Gainers' | 'Top Losers'>('All');
  const [isSimulating, setIsSimulating] = useState(false);
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [liveNotifications, setLiveNotifications] = useState<LiveNotification[]>(
    MOCK_NOTIFICATIONS.map((n) => ({ ...n, type: n.type as 'success' | 'wallet' | 'alert' }))
  );

  const wsRef = useRef<WebSocket | null>(null);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    userIdRef.current = user?.id || null;
  }, [user?.id]);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  // WebSocket real-time synchronization
  useEffect(() => {
    if (!token) {
      setWsConnected(false);
      return;
    }

    let closedByUser = false;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setWsConnected(true);
      };

      ws.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data);
          if (payload.snapshot) {
            setSnapshot(payload.snapshot);
          }
          if (payload.me) {
            setUser(payload.me);
          }
          if (payload.type === 'db:sync' && payload.event?.message) {
            const evtMsg: string = payload.event.message;
            const isRemoteActor =
              payload.event.actorId && payload.event.actorId !== userIdRef.current;

            if (isRemoteActor || payload.event.kind === 'market' || payload.event.kind === 'reset') {
              showToast(evtMsg);
              const notifId = `live-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
              setLiveNotifications((prev) => [
                {
                  id: notifId,
                  title:
                    payload.event.kind === 'market'
                      ? 'AI Market Pulse'
                      : payload.event.kind === 'transfer'
                      ? 'Instant Transfer'
                      : payload.event.kind === 'presence'
                      ? 'Tester Status'
                      : 'Live DB Update',
                  description: evtMsg,
                  date: new Date().toLocaleTimeString(),
                  type:
                    payload.event.kind === 'market'
                      ? 'alert'
                      : payload.event.kind === 'transfer'
                      ? 'wallet'
                      : 'success',
                },
                ...prev.slice(0, 29),
              ]);
            }
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        wsRef.current = null;
        if (!closedByUser) {
          const delay = Math.min(5000, 800 * Math.pow(1.5, attempt));
          attempt += 1;
          reconnectTimer = window.setTimeout(connect, delay);
        }
      };
    };

    connect();

    return () => {
      closedByUser = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [token, showToast]);

  const handleLogin = async (options: { testerPreset?: 'tester1' | 'tester2' } = {}) => {
    setLoginError(null);
    setLoginLoading(true);
    try {
      const payload = options.testerPreset
        ? { testerPreset: options.testerPreset }
        : loginInput.includes('@')
        ? { email: loginInput }
        : { name: loginInput || 'Guest Tester' };

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Sign-in failed');
      }
      setToken(data.token);
      setUser(data.user);
      setSnapshot(data.snapshot);
      setActiveTab('wallet');
      setCurrentPage('dashboard');
      showToast(`Signed in as ${data.user.name}`);
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch {
      // Ignore logout network error
    }
    wsRef.current?.close();
    setToken(null);
    setUser(null);
    setCurrentPage('dashboard');
  };

  const updateMe = async (patch: Partial<UserProfile>) => {
    const data = await apiFetch<{ user: UserProfile; snapshot: DatabaseSnapshot }>('/api/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setUser(data.user);
    setSnapshot(data.snapshot);
  };

  const handleBuy = async (assetId: string, amountRwf: number) => {
    const data = await apiFetch<{ user: UserProfile; snapshot: DatabaseSnapshot }>('/api/trades/buy', {
      method: 'POST',
      body: JSON.stringify({ assetId, amountRwf }),
    });
    setUser(data.user);
    setSnapshot(data.snapshot);
    showToast(`Bought RWF ${amountRwf.toLocaleString()}!`);
  };

  const handleSell = async (assetId: string, units: number) => {
    const data = await apiFetch<{ user: UserProfile; snapshot: DatabaseSnapshot }>('/api/trades/sell', {
      method: 'POST',
      body: JSON.stringify({ assetId, units }),
    });
    setUser(data.user);
    setSnapshot(data.snapshot);
    showToast(`Sold ${units} units!`);
  };

  const handleSendTransfer = async (toUserId: string, amountRwf: number, note: string) => {
    const data = await apiFetch<{ user: UserProfile; snapshot: DatabaseSnapshot }>(
      '/api/transfers/send',
      {
        method: 'POST',
        body: JSON.stringify({ toUserId, amountRwf, note }),
      }
    );
    setUser(data.user);
    setSnapshot(data.snapshot);
    showToast(`Sent RWF ${amountRwf.toLocaleString()}!`);
  };

  const handleJoinPool = async (poolId: string, amountRwf: number) => {
    const data = await apiFetch<{ user: UserProfile; snapshot: DatabaseSnapshot }>('/api/pools/join', {
      method: 'POST',
      body: JSON.stringify({ poolId, amountRwf }),
    });
    setUser(data.user);
    setSnapshot(data.snapshot);
    showToast(`Contributed RWF ${amountRwf.toLocaleString()} to squad!`);
  };

  const handleSimulateMarket = async (scenario?: string) => {
    setIsSimulating(true);
    try {
      const data = await apiFetch<{
        snapshot: DatabaseSnapshot;
        newsItem: NewsItem;
      }>('/api/market/simulate', {
        method: 'POST',
        body: JSON.stringify({ scenario }),
      });
      setSnapshot(data.snapshot);
      showToast(`AI Pulse: ${data.newsItem.title}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'AI simulation failed', true);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleResetDatabase = async () => {
    try {
      const data = await apiFetch<{ user: UserProfile; snapshot: DatabaseSnapshot }>('/api/db/reset', {
        method: 'POST',
      });
      setUser(data.user);
      setSnapshot(data.snapshot);
      showToast('Shared test database reset');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Reset failed', true);
    }
  };

  const handleQuickBuy = (asset: Asset) => {
    if (!user) return;
    if (asset.risk === 'High' && !user.passedQuiz) {
      setSelectedAsset(asset);
      setIsQuizModalOpen(true);
      return;
    }
    setSelectedAsset(asset);
    setIsBuyModalOpen(true);
  };

  const toggleLanguage = async () => {
    if (!user) return;
    const langs: ('EN' | 'RW' | 'FR')[] = ['EN', 'RW', 'FR'];
    const next = langs[(langs.indexOf(user.language) + 1) % langs.length];
    await updateMe({ language: next });
  };

  const filteredAssets = useMemo(() => {
    const filtered = snapshot.assets.filter(
      (a) =>
        a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.ticker.toLowerCase().includes(searchQuery.toLowerCase())
    );
    if (marketFilter === 'Top Gainers') {
      return [...filtered].sort((a, b) => b.change24h - a.change24h);
    }
    if (marketFilter === 'Top Losers') {
      return [...filtered].sort((a, b) => a.change24h - b.change24h);
    }
    return filtered;
  }, [searchQuery, marketFilter, snapshot.assets]);

  const holdingsSummary = useMemo(() => {
    if (!user) return { items: [], totalHoldingsValue: 0 };
    const items = snapshot.assets
      .filter((a) => (user.holdings[a.id] || 0) > 0)
      .map((a) => {
        const units = user.holdings[a.id] || 0;
        const value = Math.round(units * a.price);
        return { asset: a, units, value };
      });
    const totalHoldingsValue = items.reduce((sum, item) => sum + item.value, 0);
    return { items, totalHoldingsValue };
  }, [user, snapshot.assets]);

  const onlineCount = useMemo(
    () => snapshot.directory.filter((d) => d.isOnline).length,
    [snapshot.directory]
  );

  // Login screen
  if (!user || !token) {
    return (
      <div className="min-h-screen bg-midnight flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-7">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="w-16 h-16 bg-brand rounded-2xl flex items-center justify-center">
              <TrendingUp className="text-midnight" size={32} />
            </div>
            <h1 className="text-3xl font-bold text-white">YouthInvest Rwanda</h1>
            <p className="text-sm text-gray-400">
              Real-time multi-user test sandbox. Open on two browsers or devices to test live syncing together.
            </p>
          </div>

          {/* 2-Person Quick Join */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-gray-400 text-center">
              Quick Join for 2-Person Test
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                disabled={loginLoading}
                onClick={() => handleLogin({ testerPreset: 'tester1' })}
                className="glass-card border border-brand/30 hover:bg-brand/10 text-left p-4 space-y-1 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand">Tester 1</span>
                  <Users size={14} className="text-brand" />
                </div>
                <div className="font-bold text-white">Shema A.</div>
                <div className="text-[11px] text-gray-400">@shema_invest</div>
              </button>
              <button
                disabled={loginLoading}
                onClick={() => handleLogin({ testerPreset: 'tester2' })}
                className="glass-card border border-success/30 hover:bg-success/10 text-left p-4 space-y-1 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-success">Tester 2</span>
                  <Users size={14} className="text-success" />
                </div>
                <div className="font-bold text-white">Aline M.</div>
                <div className="text-[11px] text-gray-400">@aline_kigali</div>
              </button>
            </div>
          </div>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/5" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-midnight px-2 text-gray-500">or join with custom name/email</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Name or Email</label>
              <input
                type="text"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                placeholder="e.g. Jean Paul or jean@example.com"
                className="w-full bg-[#2b3139] border border-white/5 rounded-lg p-4 outline-none focus:border-brand/50 text-white"
              />
            </div>

            {loginError && <p className="text-xs text-danger">{loginError}</p>}

            <button
              disabled={loginLoading}
              onClick={() => handleLogin()}
              className="btn-primary w-full disabled:opacity-50"
            >
              {loginLoading ? 'Connecting...' : 'Continue to Live Sandbox'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cashBalance = user.isSandbox ? user.sandboxBalance : user.balance;
  const totalNetWorth = cashBalance + holdingsSummary.totalHoldingsValue;

  return (
    <div className="min-h-screen bg-midnight text-gray-100 pb-32">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-midnight/85 backdrop-blur-md border-b border-white/5 px-4 md:px-8 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 flex-1">
          <div
            className="flex items-center gap-2 cursor-pointer shrink-0"
            onClick={() => {
              setCurrentPage('dashboard');
              setActiveTab('market');
            }}
          >
            <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center">
              <TrendingUp className="text-midnight" size={20} />
            </div>
            <h1 className="text-xl font-bold tracking-tight hidden sm:block">YouthInvest</h1>
          </div>

          <div className="relative flex-1 max-w-md hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input
              type="text"
              placeholder="Search assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-midnight-light border border-white/5 rounded-xl py-2 pl-10 pr-4 text-sm outline-none focus:border-brand/50 transition-colors"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setActiveTab('community');
              setCurrentPage('live-room');
            }}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass text-xs font-bold transition-colors',
              currentPage === 'live-room' && activeTab === 'community'
                ? 'border-brand/40 text-brand'
                : 'text-gray-200 hover:bg-white/10'
            )}
            title="Open 2-Person Live Test Room"
          >
            <Radio size={14} className={wsConnected ? 'text-success animate-pulse' : 'text-warning'} />
            <span>{onlineCount} Online</span>
          </button>

          <button
            onClick={() => {
              setCurrentPage('academy');
              setActiveTab('community');
            }}
            className={cn(
              'p-2 glass rounded-xl transition-colors',
              currentPage === 'academy' ? 'text-brand' : 'text-gray-400 hover:text-white'
            )}
            title="Academy"
          >
            <BookOpen size={18} />
          </button>

          <button
            onClick={() => setCurrentPage('notifications')}
            className={cn(
              'p-2 glass rounded-xl transition-colors',
              currentPage === 'notifications' ? 'text-brand' : 'text-gray-400 hover:text-white'
            )}
            title="Notifications"
          >
            <Bell size={18} />
          </button>

          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl glass text-xs font-bold hover:bg-white/10 transition-colors"
          >
            <Globe size={15} className="text-success" />
            {user.language}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4 md:p-8 max-w-7xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {currentPage === 'notifications' ? (
            <motion.div
              key="notifications"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('dashboard')} className="p-2 hover:bg-white/5 rounded-full">
                  <X size={24} />
                </button>
                <h2 className="text-2xl font-bold">Notifications</h2>
              </div>
              <div className="space-y-3">
                {liveNotifications.map((n) => (
                  <div key={n.id} className="glass-card flex gap-4">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                        n.type === 'success'
                          ? 'bg-success/20 text-success'
                          : n.type === 'alert'
                          ? 'bg-warning/20 text-warning'
                          : 'bg-blue-500/20 text-blue-500'
                      )}
                    >
                      {n.type === 'success' ? (
                        <CheckCircle2 size={20} />
                      ) : n.type === 'alert' ? (
                        <TrendingUp size={20} />
                      ) : (
                        <Wallet size={20} />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold">{n.title}</h4>
                        <span className="text-[10px] text-gray-500">{n.date}</span>
                      </div>
                      <p className="text-sm text-gray-400 mt-1">{n.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : currentPage === 'account-info' ? (
            <motion.div
              key="account-info"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <AccountInfoPage
                user={user}
                onBack={() => setCurrentPage('dashboard')}
                onNavigate={(page) => setCurrentPage(page)}
                onLogout={handleLogout}
                onNotify={showToast}
              />
            </motion.div>
          ) : currentPage === 'gift-cards' ? (
            <motion.div
              key="gift-cards"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('dashboard')} className="p-2 hover:bg-white/5 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Gift Cards</h2>
              </div>
              <div className="glass-card flex flex-col items-center justify-center py-12 text-center space-y-4">
                <Smartphone size={48} className="text-gray-600" />
                <p className="text-gray-400">You don't have any gift cards yet.</p>
                <button
                  onClick={() => showToast('Gift card store coming soon')}
                  className="btn-primary"
                >
                  Buy Gift Card
                </button>
              </div>
            </motion.div>
          ) : currentPage === 'payment-methods' ? (
            <motion.div
              key="payment-methods"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('dashboard')} className="p-2 hover:bg-white/5 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Payment Methods</h2>
              </div>
              <div className="space-y-4">
                <div className="glass-card flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-brand/10 rounded-lg flex items-center justify-center">
                      <Smartphone className="text-brand" size={20} />
                    </div>
                    <div>
                      <div className="font-bold">Mobile Money</div>
                      <div className="text-xs text-gray-500">MTN/Airtel Rwanda</div>
                    </div>
                  </div>
                  <div className="text-success text-xs font-bold">Active</div>
                </div>
                <button
                  onClick={() => showToast('Mobile Money is active for test deposits')}
                  className="w-full py-4 border-2 border-dashed border-white/10 rounded-2xl text-gray-500 hover:text-white hover:border-white/20 transition-all flex items-center justify-center gap-2"
                >
                  <PlusCircle size={20} />
                  Add New Method
                </button>
              </div>
            </motion.div>
          ) : currentPage === 'preferences' ? (
            <motion.div
              key="preferences"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('dashboard')} className="p-2 hover:bg-white/5 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Preferences</h2>
              </div>
              <div className="glass-card space-y-0 p-0 overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-white/5">
                  <span className="text-sm text-gray-400">Language</span>
                  <button onClick={toggleLanguage} className="text-sm text-brand font-bold">
                    {user.language}
                  </button>
                </div>
                <div className="flex items-center justify-between p-4 border-b border-white/5">
                  <span className="text-sm text-gray-400">Trading Mode</span>
                  <button
                    onClick={() => updateMe({ isSandbox: !user.isSandbox })}
                    className="text-sm text-brand font-bold"
                  >
                    {user.isSandbox ? 'Sandbox' : 'Live'}
                  </button>
                </div>
                <div className="flex items-center justify-between p-4 border-b border-white/5">
                  <span className="text-sm text-gray-400">Currency</span>
                  <span className="text-sm text-gray-300">RWF</span>
                </div>
                <div className="flex items-center justify-between p-4">
                  <span className="text-sm text-gray-400">Theme</span>
                  <span className="text-sm text-gray-300">Dark</span>
                </div>
              </div>
            </motion.div>
          ) : currentPage === 'account-name' ? (
            <motion.div
              key="account-name"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button
                  onClick={() => {
                    setIsEditingName(false);
                    setCurrentPage('account-info');
                  }}
                  className="p-2 hover:bg-white/5 rounded-full"
                >
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Account Name</h2>
              </div>
              <div className="glass-card space-y-4">
                <div>
                  <label className="text-xs text-gray-500 block mb-2">Display Name</label>
                  {isEditingName ? (
                    <div className="flex items-center gap-3">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        className="flex-1 bg-midnight-light border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-brand/50"
                        placeholder="Enter display name"
                      />
                      <button
                        onClick={async () => {
                          const trimmed = draftName.trim();
                          if (trimmed) {
                            await updateMe({ name: trimmed });
                            setIsEditingName(false);
                            showToast('Display name synced across testers');
                          }
                        }}
                        className="btn-primary px-4 py-2 text-sm"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold">{user.name}</span>
                      <button
                        onClick={() => {
                          setDraftName(user.name);
                          setIsEditingName(true);
                        }}
                        className="p-2 hover:bg-white/5 rounded-lg text-brand"
                        aria-label="Edit Display Name"
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  Changes sync immediately to the other connected tester in the Live Room.
                </p>
              </div>
            </motion.div>
          ) : currentPage === 'verifications' ? (
            <motion.div
              key="verifications"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('account-info')} className="p-2 hover:bg-white/5 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Verifications</h2>
              </div>
              <div className="space-y-4">
                <div className="glass-card flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-success/10 rounded-full flex items-center justify-center">
                      <CheckCircle2 className="text-success" size={20} />
                    </div>
                    <div>
                      <div className="font-bold">Identity Verified</div>
                      <div className="text-xs text-gray-500">KYC Level 2</div>
                    </div>
                  </div>
                  <div className="text-success text-xs font-bold">Completed</div>
                </div>
                <div className="glass-card flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-brand/10 rounded-full flex items-center justify-center">
                      <Smartphone className="text-brand" size={20} />
                    </div>
                    <div>
                      <div className="font-bold">Phone Verified</div>
                      <div className="text-xs text-gray-500">+250 78* *** 123</div>
                    </div>
                  </div>
                  <div className="text-success text-xs font-bold">Completed</div>
                </div>
              </div>
            </motion.div>
          ) : currentPage === 'account-addresses' ? (
            <motion.div
              key="account-addresses"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('account-info')} className="p-2 hover:bg-white/5 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Account Addresses</h2>
              </div>
              <div className="space-y-4">
                <div
                  onClick={() => {
                    navigator.clipboard?.writeText(`RW78-MTN-${user.uid}`);
                    showToast('RWF Wallet address copied');
                  }}
                  className="glass-card p-4 space-y-2 cursor-pointer hover:bg-white/5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">RWF Wallet</span>
                    <Copy size={14} className="text-gray-500" />
                  </div>
                  <div className="font-mono text-sm break-all">RW78-MTN-{user.uid}</div>
                </div>
                <div
                  onClick={() => {
                    navigator.clipboard?.writeText(`CMA-RSE-${user.id.toUpperCase()}-${user.uid}`);
                    showToast('Asset Account address copied');
                  }}
                  className="glass-card p-4 space-y-2 cursor-pointer hover:bg-white/5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">Asset Account</span>
                    <Copy size={14} className="text-gray-500" />
                  </div>
                  <div className="font-mono text-sm break-all">
                    CMA-RSE-{user.id.toUpperCase()}-{user.uid}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : currentPage === 'history' ? (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('account-info')} className="p-2 hover:bg-white/5 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Live History</h2>
              </div>
              <div className="space-y-3">
                {snapshot.transactions.map((item) => (
                  <div key={item.id} className="glass-card flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center',
                          item.type === 'Buy'
                            ? 'bg-brand/10 text-brand'
                            : item.type === 'Sell'
                            ? 'bg-warning/10 text-warning'
                            : 'bg-success/10 text-success'
                        )}
                      >
                        {item.type === 'Buy' ? (
                          <ArrowUpRight size={20} />
                        ) : item.type === 'Sell' ? (
                          <ArrowDownLeft size={20} />
                        ) : (
                          <PlusCircle size={20} />
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-sm">
                          {item.type} • {item.assetName || item.poolName || item.targetUserName || 'Market'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {item.userName} • {new Date(item.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-sm">
                        {item.amountRwf > 0 ? `RWF ${item.amountRwf.toLocaleString()}` : 'AI Tick'}
                      </div>
                      <div className="text-[10px] text-success font-bold uppercase">Synced</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : currentPage === 'registration-info' ? (
            <motion.div
              key="registration-info"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('account-info')} className="p-2 hover:bg-white/5 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Registration Info</h2>
              </div>
              <div className="glass-card space-y-0 p-0 overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-white/5">
                  <span className="text-sm text-gray-400">Account Email</span>
                  <span className="text-sm text-gray-300">{user.email}</span>
                </div>
                <div className="flex items-center justify-between p-4 border-b border-white/5">
                  <span className="text-sm text-gray-400">Account Type</span>
                  <span className="text-sm text-gray-300">Individual Investor</span>
                </div>
                <div className="flex items-center justify-between p-4">
                  <span className="text-sm text-gray-400">Tax Residence</span>
                  <span className="text-sm text-gray-300">Rwanda</span>
                </div>
              </div>
            </motion.div>
          ) : currentPage === 'security-privacy' ? (
            <motion.div
              key="security-privacy"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setCurrentPage('dashboard')} className="p-2 hover:bg-white/5 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Security &amp; Privacy</h2>
              </div>
              <div className="glass-card space-y-0 p-0 overflow-hidden">
                {[
                  { key: 'twoFactor' as const, label: 'Two-Factor Auth' },
                  { key: 'biometric' as const, label: 'Biometric Login' },
                  { key: 'privacyMode' as const, label: 'Privacy Mode' },
                ].map((item, idx) => {
                  const enabled = user.securitySettings[item.key];
                  return (
                    <button
                      key={item.key}
                      onClick={() =>
                        updateMe({
                          securitySettings: {
                            ...user.securitySettings,
                            [item.key]: !enabled,
                          },
                        })
                      }
                      className={cn(
                        'w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors',
                        idx < 2 && 'border-b border-white/5'
                      )}
                    >
                      <span className="text-sm text-gray-400">{item.label}</span>
                      <div
                        className={cn(
                          'w-10 h-5 rounded-full relative transition-colors',
                          enabled ? 'bg-success/20' : 'bg-white/10'
                        )}
                      >
                        <div
                          className={cn(
                            'absolute top-1 w-3 h-3 rounded-full transition-all',
                            enabled ? 'right-1 bg-success' : 'left-1 bg-gray-500'
                          )}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          ) : activeTab === 'wallet' ? (
            <motion.div
              key="wallet"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold border border-indigo-500/20">
                    {user.name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">My Portfolio</h2>
                    <div className="text-xs text-gray-400">{user.name} • {user.username}</div>
                  </div>
                </div>
                <button
                  onClick={() => updateMe({ isSandbox: !user.isSandbox })}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors',
                    user.isSandbox
                      ? 'bg-warning/15 text-warning border-warning/30'
                      : 'bg-success/15 text-success border-success/30'
                  )}
                >
                  {user.isSandbox ? 'Sandbox Mode' : 'Live Mode'}
                </button>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 }}
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e2329] to-[#0b0e11] p-6 border border-white/5 shadow-2xl"
              >
                <div
                  className="absolute inset-0 opacity-10 pointer-events-none"
                  style={{
                    backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
                    backgroundSize: '16px 16px',
                  }}
                />
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center justify-between text-sm text-gray-400">
                    <span>Total Portfolio Value</span>
                    <span className="text-xs text-success font-medium">Live Sync Active</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl text-gray-400 font-bold">RWF</span>
                    <span className="text-4xl font-bold">
                      {user.securitySettings.privacyMode ? '••••••' : totalNetWorth.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 pt-1">
                    <span>
                      Cash: <strong className="text-white">RWF {cashBalance.toLocaleString()}</strong>
                    </span>
                    <span>
                      Holdings:{' '}
                      <strong className="text-success">
                        RWF {holdingsSummary.totalHoldingsValue.toLocaleString()}
                      </strong>
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Big Sell & Buy Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16 }}
                className="grid grid-cols-2 gap-4"
              >
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsSellModalOpen(true)}
                  className="flex items-center justify-center gap-2 py-4 bg-[#1e2329] rounded-2xl border border-white/5 hover:bg-white/5 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-gray-300 group-hover:text-white">
                    <ArrowDownLeft size={20} />
                  </div>
                  <span className="font-bold">Sell</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setSelectedAsset(snapshot.assets[0] || null);
                    setIsBuyModalOpen(true);
                  }}
                  className="flex items-center justify-center gap-2 py-4 bg-[#8a3ffc] rounded-2xl hover:bg-[#7a2ffc] transition-colors group"
                >
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white">
                    <ArrowUpRight size={20} />
                  </div>
                  <span className="font-bold">Buy</span>
                </motion.button>
              </motion.div>

              {/* Held Assets */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24 }}
                className="space-y-4 pt-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">Your Assets</h3>
                  <button
                    onClick={() => setActiveTab('market')}
                    className="text-sm text-gray-500 flex items-center gap-1 hover:text-brand transition-colors"
                  >
                    See All <ChevronRight size={14} />
                  </button>
                </div>

                {holdingsSummary.items.length === 0 ? (
                  <div className="glass-card text-center py-8 text-sm text-gray-400">
                    No asset holdings yet. Tap Buy to invest!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {holdingsSummary.items.map(({ asset, units, value }) => (
                      <div
                        key={asset.id}
                        onClick={() => handleQuickBuy(asset)}
                        className="glass-card flex items-center justify-between py-3 cursor-pointer hover:bg-white/5"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold bg-brand/10 text-brand">
                            {asset.ticker[0]}
                          </div>
                          <div>
                            <div className="font-bold text-sm">{asset.name}</div>
                            <div className="text-[11px] text-gray-500">
                              {units} {asset.ticker} @ RWF {asset.price.toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-sm">RWF {value.toLocaleString()}</div>
                          <div
                            className={cn(
                              'text-[11px] font-medium',
                              asset.change24h >= 0 ? 'text-success' : 'text-danger'
                            )}
                          >
                            {asset.change24h >= 0 ? '+' : ''}
                            {asset.change24h}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            </motion.div>
          ) : activeTab === 'market' ? (
            <motion.div
              key="market"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {(['All', 'Top Gainers', 'Top Losers'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setMarketFilter(filter)}
                      className={cn(
                        'px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
                        marketFilter === filter
                          ? 'bg-brand text-midnight'
                          : 'bg-[#2b3139] text-gray-400 hover:bg-white/5'
                      )}
                    >
                      {filter}
                    </button>
                  ))}
                </div>

                <button
                  disabled={isSimulating}
                  onClick={() => handleSimulateMarket()}
                  className="btn-primary py-2 px-3.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Sparkles size={14} className={isSimulating ? 'animate-spin' : ''} />
                  {isSimulating ? 'Simulating...' : 'AI Market Pulse'}
                </button>
              </div>

              <div className="space-y-3">
                {filteredAssets.map((asset) => (
                  <div
                    key={asset.id}
                    onClick={() => handleQuickBuy(asset)}
                    className="glass-card flex items-center justify-between cursor-pointer hover:bg-white/5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-midnight-light flex items-center justify-center font-bold text-brand border border-white/5">
                        {asset.ticker[0]}
                      </div>
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          {asset.name}
                          <RiskShield level={asset.risk} />
                        </div>
                        <div className="text-xs text-gray-500">
                          {asset.ticker} • {asset.category}
                        </div>
                      </div>
                    </div>

                    <div className="hidden sm:block">
                      <Sparkline
                        data={asset.sparkline}
                        color={asset.change24h >= 0 ? '#02C076' : '#CF304A'}
                      />
                    </div>

                    <div className="text-right">
                      <div className="font-mono font-bold">RWF {asset.price.toLocaleString()}</div>
                      <div
                        className={cn(
                          'text-xs font-medium flex items-center justify-end gap-1',
                          asset.change24h >= 0 ? 'text-success' : 'text-danger'
                        )}
                      >
                        {asset.change24h >= 0 ? '+' : ''}
                        {asset.change24h}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : activeTab === 'news' ? (
            <motion.div
              key="news"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <NewsPage
                news={snapshot.news}
                isSimulating={isSimulating}
                onSimulate={() => handleSimulateMarket()}
              />
            </motion.div>
          ) : activeTab === 'account' ? (
            <motion.div
              key="account"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div
                onClick={() => setCurrentPage('account-info')}
                className="glass-card flex items-center justify-between cursor-pointer hover:bg-white/5"
              >
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-brand/20 flex items-center justify-center text-brand text-xl font-bold border border-brand/30">
                    {user.name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{user.name}</h3>
                    <p className="text-sm text-gray-500">{user.username}</p>
                  </div>
                </div>
                <ChevronRight className="text-gray-500" />
              </div>

              <div className="grid grid-cols-4 gap-4">
                {[
                  {
                    icon: Wallet,
                    label: 'Receive',
                    onClick: () => setCurrentPage('account-addresses'),
                  },
                  {
                    icon: Send,
                    label: 'Send',
                    onClick: () => {
                      setSendRecipientId(null);
                      setIsSendModalOpen(true);
                    },
                  },
                  {
                    icon: Activity,
                    label: 'Sell',
                    onClick: () => setIsSellModalOpen(true),
                  },
                  {
                    icon: Zap,
                    label: 'Buy',
                    onClick: () => {
                      setSelectedAsset(snapshot.assets[0] || null);
                      setIsBuyModalOpen(true);
                    },
                  },
                ].map((action) => (
                  <button
                    key={action.label}
                    onClick={action.onClick}
                    className="flex flex-col items-center gap-2"
                  >
                    <div className="w-12 h-12 glass rounded-full flex items-center justify-center text-gray-300 hover:text-brand transition-colors">
                      <action.icon size={20} />
                    </div>
                    <span className="text-xs text-gray-400">{action.label}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {[
                  { icon: Radio, label: '2-Person Live Test Room', onClick: () => { setActiveTab('community'); setCurrentPage('live-room'); } },
                  { icon: Smartphone, label: 'Gift Cards', onClick: () => setCurrentPage('gift-cards') },
                  { icon: Wallet, label: 'Payment Methods', onClick: () => setCurrentPage('payment-methods') },
                  { icon: Settings, label: 'Preferences', onClick: () => setCurrentPage('preferences') },
                  { icon: Shield, label: 'Security & Privacy', onClick: () => setCurrentPage('security-privacy') },
                  { icon: BookOpen, label: 'Academy', onClick: () => { setCurrentPage('academy'); setActiveTab('community'); } },
                ].map((item) => (
                  <button
                    key={item.label}
                    onClick={item.onClick}
                    className="w-full glass-card flex items-center justify-between py-4 hover:bg-white/5"
                  >
                    <div className="flex items-center gap-3">
                      <item.icon size={20} className="text-gray-400" />
                      <span className="font-medium">{item.label}</span>
                    </div>
                    <ChevronRight size={18} className="text-gray-500" />
                  </button>
                ))}
              </div>

              <button
                onClick={handleLogout}
                className="w-full btn-secondary text-danger border-danger/20 hover:bg-danger/5"
              >
                Switch Tester / Log Out
              </button>
            </motion.div>
          ) : activeTab === 'community' ? (
            <motion.div
              key="community"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className="flex gap-3 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setCurrentPage('live-room')}
                  className={cn(
                    'px-5 py-2 rounded-full whitespace-nowrap flex items-center gap-1.5 text-sm font-medium',
                    currentPage === 'live-room' ? 'bg-brand text-midnight font-bold' : 'glass'
                  )}
                >
                  <Radio size={14} /> Live Room
                </button>
                <button
                  onClick={() => setCurrentPage('academy')}
                  className={cn(
                    'px-5 py-2 rounded-full whitespace-nowrap text-sm font-medium',
                    currentPage === 'academy' ? 'bg-brand text-midnight font-bold' : 'glass'
                  )}
                >
                  Academy
                </button>
                <button
                  onClick={() => setCurrentPage('agri')}
                  className={cn(
                    'px-5 py-2 rounded-full whitespace-nowrap text-sm font-medium',
                    currentPage === 'agri' ? 'bg-brand text-midnight font-bold' : 'glass'
                  )}
                >
                  Agri-Pools
                </button>
                <button
                  onClick={() => setCurrentPage('energy')}
                  className={cn(
                    'px-5 py-2 rounded-full whitespace-nowrap text-sm font-medium',
                    currentPage === 'energy' ? 'bg-brand text-midnight font-bold' : 'glass'
                  )}
                >
                  Energy
                </button>
              </div>

              {currentPage === 'live-room' && (
                <LiveRoomView
                  user={user}
                  snapshot={snapshot}
                  isConnected={wsConnected}
                  isSimulating={isSimulating}
                  onSimulateMarket={(scenario) => handleSimulateMarket(scenario)}
                  onOpenSend={(recipientId) => {
                    setSendRecipientId(recipientId);
                    setIsSendModalOpen(true);
                  }}
                  onResetDatabase={handleResetDatabase}
                />
              )}
              {currentPage === 'academy' && <AcademyPage />}
              {currentPage === 'agri' && (
                <CategoryPage
                  category="Agri"
                  icon={Sprout}
                  color="bg-success/20"
                  assets={snapshot.assets}
                  pools={snapshot.pools}
                  onSelectAsset={handleQuickBuy}
                  onJoinPool={(pool) => {
                    setSelectedPool(pool);
                    setIsPoolModalOpen(true);
                  }}
                />
              )}
              {currentPage === 'energy' && (
                <CategoryPage
                  category="Energy"
                  icon={Zap}
                  color="bg-warning/20"
                  assets={snapshot.assets}
                  pools={snapshot.pools}
                  onSelectAsset={handleQuickBuy}
                  onJoinPool={(pool) => {
                    setSelectedPool(pool);
                    setIsPoolModalOpen(true);
                  }}
                />
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </main>

      {/* Ticker Tape */}
      <TickerTape assets={snapshot.assets} />

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-midnight-light border-t border-white/5 px-6 py-2.5 flex items-center justify-between z-50 h-[62px]">
        <button
          onClick={() => {
            setActiveTab('wallet');
            setCurrentPage('dashboard');
          }}
          className={cn('nav-item', activeTab === 'wallet' && 'active')}
        >
          <Wallet size={22} />
          <span className="text-[10px]">Wallet</span>
        </button>
        <button
          onClick={() => {
            setActiveTab('market');
            setCurrentPage('dashboard');
          }}
          className={cn('nav-item', activeTab === 'market' && 'active')}
        >
          <BarChart3 size={22} />
          <span className="text-[10px]">Market</span>
        </button>
        <button
          onClick={() => {
            setActiveTab('news');
            setCurrentPage('dashboard');
          }}
          className={cn('nav-item', activeTab === 'news' && 'active')}
        >
          <Newspaper size={22} />
          <span className="text-[10px]">News</span>
        </button>
        <button
          onClick={() => {
            setActiveTab('community');
            setCurrentPage('live-room');
          }}
          className={cn('nav-item', activeTab === 'community' && 'active')}
        >
          <Users size={22} />
          <span className="text-[10px]">Community</span>
        </button>
        <button
          onClick={() => {
            setActiveTab('account');
            setCurrentPage('dashboard');
          }}
          className={cn('nav-item', activeTab === 'account' && 'active')}
        >
          <User size={22} />
          <span className="text-[10px]">Account</span>
        </button>
      </nav>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={cn(
              'fixed bottom-28 left-1/2 -translate-x-1/2 z-50 bg-midnight-light border text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-sm max-w-[90vw]',
              toast.isError ? 'border-danger/50' : 'border-success/40'
            )}
          >
            {toast.isError ? (
              <X size={16} className="text-danger shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="text-success shrink-0" />
            )}
            <span className="truncate">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <BuyAssetModal
        assets={snapshot.assets}
        initialAsset={selectedAsset}
        isOpen={isBuyModalOpen}
        onClose={() => setIsBuyModalOpen(false)}
        user={user}
        onBuy={handleBuy}
      />

      <SellAssetModal
        assets={snapshot.assets}
        isOpen={isSellModalOpen}
        onClose={() => setIsSellModalOpen(false)}
        user={user}
        onSell={handleSell}
      />

      <SendTransferModal
        isOpen={isSendModalOpen}
        onClose={() => setIsSendModalOpen(false)}
        user={user}
        directory={snapshot.directory}
        initialRecipientId={sendRecipientId}
        onSend={handleSendTransfer}
      />

      <JoinPoolModal
        pool={selectedPool}
        isOpen={isPoolModalOpen}
        onClose={() => setIsPoolModalOpen(false)}
        user={user}
        onJoin={handleJoinPool}
      />

      <QuizModal
        isOpen={isQuizModalOpen}
        onClose={() => setIsQuizModalOpen(false)}
        onPass={async () => {
          await updateMe({ passedQuiz: true });
          setIsQuizModalOpen(false);
          setIsBuyModalOpen(true);
          showToast('Risk Shield unlocked!');
        }}
      />
    </div>
  );
}
