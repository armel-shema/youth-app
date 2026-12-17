import React, { useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  PlusCircle,
  RefreshCw,
  Send,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { cn } from '../lib/utils.ts';
import type { DatabaseSnapshot, UserProfile } from '../types.ts';

export const LiveRoomView = ({
  user,
  snapshot,
  isConnected,
  isSimulating,
  onSimulateMarket,
  onOpenSend,
  onResetDatabase,
}: {
  user: UserProfile;
  snapshot: DatabaseSnapshot;
  isConnected: boolean;
  isSimulating: boolean;
  onSimulateMarket: (scenario: string) => Promise<void>;
  onOpenSend: (recipientId: string) => void;
  onResetDatabase: () => Promise<void>;
}) => {
  const [scenario, setScenario] = useState('RSE Telecom & Banking Rally');
  const [resetting, setResetting] = useState(false);

  const presets = [
    'RSE Telecom & Banking Rally',
    'Musanze Agri Harvest Boom',
    'Clean Solar Energy Surge',
    'BNR Interest Rate Hold',
  ];

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetDatabase();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Room Header */}
      <div className="glass-card border border-brand/20 bg-gradient-to-br from-[#1e2329] to-[#12161c] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'w-2.5 h-2.5 rounded-full',
                  isConnected ? 'bg-success animate-pulse' : 'bg-warning'
                )}
              />
              <h2 className="text-xl font-bold">2-Person Live Test Room</h2>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Open the Shared App URL on two devices or browser tabs as Tester 1 &amp; Tester 2 to watch trades, P2P transfers, squad pools, and AI market ticks sync instantly.
            </p>
          </div>
          <button
            onClick={handleReset}
            disabled={resetting}
            className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
          >
            <RefreshCw size={14} className={resetting ? 'animate-spin' : ''} />
            Reset Shared DB
          </button>
        </div>

        {/* Connected Testers */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
            <Users size={14} className="text-brand" />
            Testers in Shared Database ({snapshot.directory.filter((d) => d.isOnline).length} Online)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {snapshot.directory.map((member) => {
              const isMe = member.id === user.id;
              return (
                <div
                  key={member.id}
                  className={cn(
                    'flex items-center justify-between p-3 rounded-xl border',
                    isMe
                      ? 'bg-brand/10 border-brand/30'
                      : 'bg-midnight-light/80 border-white/5'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-indigo-500/30 flex items-center justify-center font-bold text-indigo-200">
                        {member.name[0]?.toUpperCase()}
                      </div>
                      <span
                        className={cn(
                          'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-midnight',
                          member.isOnline ? 'bg-success' : 'bg-gray-600'
                        )}
                      />
                    </div>
                    <div>
                      <div className="font-bold text-sm flex items-center gap-1.5">
                        {member.name}
                        {isMe && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand/20 text-brand">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400">
                        {member.username} • {member.isOnline ? 'Online' : 'Offline'}
                      </div>
                    </div>
                  </div>
                  {!isMe && (
                    <button
                      onClick={() => onOpenSend(member.id)}
                      className="px-3 py-1.5 rounded-lg bg-brand text-midnight text-xs font-bold flex items-center gap-1 hover:bg-brand/90"
                    >
                      <Send size={12} /> Send RWF
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Gemini AI Market Simulator */}
      <div className="glass-card border border-white/5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-brand/15 text-brand flex items-center justify-center">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="font-bold text-base">AI Market Pulse Simulator</h3>
              <p className="text-xs text-gray-400">
                Uses Gemini AI on the server to shift live Rwandan asset prices &amp; publish breaking RSE news to all connected testers.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-gray-400">
            Ticks: {snapshot.tickCount}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p}
              onClick={() => setScenario(p)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs transition-colors',
                scenario === p
                  ? 'bg-brand text-midnight font-bold'
                  : 'bg-midnight-light text-gray-300 hover:bg-white/10'
              )}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            placeholder="Describe a market scenario..."
            className="flex-1 bg-midnight-light border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-brand/50"
          />
          <button
            disabled={isSimulating}
            onClick={() => onSimulateMarket(scenario)}
            className="btn-primary px-5 py-2.5 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Zap size={16} className={isSimulating ? 'animate-pulse' : ''} />
            {isSimulating ? 'Running AI Tick...' : 'Run AI Market Tick'}
          </button>
        </div>
      </div>

      {/* Live Shared Database Ledger */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Activity size={18} className="text-success" />
            Live Shared Database Ledger
          </h3>
          <span className="text-xs text-gray-500">
            {snapshot.transactions.length} recent events
          </span>
        </div>

        <div className="space-y-2.5">
          {snapshot.transactions.map((tx) => (
            <div
              key={tx.id}
              className="glass-card flex items-center justify-between p-3.5 border border-white/5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
                    tx.type === 'Buy'
                      ? 'bg-brand/15 text-brand'
                      : tx.type === 'Sell'
                      ? 'bg-warning/15 text-warning'
                      : tx.type === 'Transfer'
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : tx.type === 'PoolJoin'
                      ? 'bg-success/15 text-success'
                      : 'bg-purple-500/20 text-purple-300'
                  )}
                >
                  {tx.type === 'Buy' ? (
                    <ArrowUpRight size={17} />
                  ) : tx.type === 'Sell' ? (
                    <ArrowDownLeft size={17} />
                  ) : tx.type === 'Transfer' ? (
                    <Send size={16} />
                  ) : tx.type === 'PoolJoin' ? (
                    <PlusCircle size={17} />
                  ) : (
                    <Sparkles size={16} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">
                    {tx.type === 'Buy' && `${tx.userName} bought ${tx.units} ${tx.assetTicker}`}
                    {tx.type === 'Sell' && `${tx.userName} sold ${tx.units} ${tx.assetTicker}`}
                    {tx.type === 'Transfer' && `${tx.userName} → ${tx.targetUserName}`}
                    {tx.type === 'PoolJoin' && `${tx.userName} joined ${tx.poolName}`}
                    {tx.type === 'MarketTick' && `AI Market Tick (${tx.userName})`}
                  </div>
                  <div className="text-xs text-gray-400 truncate">
                    {tx.note || tx.assetName || tx.poolName} •{' '}
                    {new Date(tx.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              </div>
              {tx.amountRwf > 0 && (
                <div className="text-right shrink-0 ml-3">
                  <div className="font-mono font-bold text-sm">
                    RWF {tx.amountRwf.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-success font-bold uppercase">Synced</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
