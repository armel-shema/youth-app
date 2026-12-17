import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Info,
  Send,
  Smartphone,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import type { Asset, DirectoryUser, InvestmentPool, UserProfile } from '../types.ts';

export const BuyAssetModal = ({
  assets,
  initialAsset,
  isOpen,
  onClose,
  user,
  onBuy,
}: {
  assets: Asset[];
  initialAsset: Asset | null;
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onBuy: (assetId: string, amountRwf: number) => Promise<void>;
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialAsset?.id || assets[0]?.id || '1');
  const [amount, setAmount] = useState<string>('5000');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialAsset) {
      setSelectedId(initialAsset.id);
    } else if (assets[0]) {
      setSelectedId(assets[0].id);
    }
    setError(null);
  }, [initialAsset, isOpen, assets]);

  if (!isOpen) return null;

  const asset = assets.find((a) => a.id === selectedId) || assets[0];
  if (!asset) return null;

  const rwfAmount = parseFloat(amount) || 0;
  const slice = (rwfAmount / asset.price).toFixed(4);
  const available = user.isSandbox ? user.sandboxBalance : user.balance;

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onBuy(asset.id, rwfAmount);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Order failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="glass-card max-w-md w-full border border-white/10">
        <div className="flex justify-between items-center mb-5">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <ArrowUpRight className="text-brand" size={20} />
              Buy a Slice of {asset.ticker}
            </h3>
            <p className="text-sm text-gray-400">
              {asset.name} • RWF {asset.price.toLocaleString()}/unit
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-gray-400 uppercase tracking-wider mb-1.5 block">
              Select Asset
            </label>
            <select
              value={asset.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full bg-midnight-light border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-brand/50"
            >
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.ticker} — {a.name} (RWF {a.price.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div className="bg-midnight-light p-4 rounded-xl border border-white/5">
            <div className="flex justify-between text-xs text-gray-400 uppercase tracking-wider mb-2">
              <span>Amount in RWF (Min 500)</span>
              <span>Avail: RWF {available.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-gray-500">RWF</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500"
                className="bg-transparent text-3xl font-bold w-full outline-none text-white"
              />
            </div>
            <div className="flex gap-2 mt-3">
              {[1000, 5000, 10000, 25000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-gray-300"
                >
                  {preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-400">Estimated Slice</span>
            <span className="font-mono text-success">
              {slice} {asset.ticker}
            </span>
          </div>

          <div className="glass p-3.5 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Info size={16} className="text-success" />
              Where is my money?
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">
              {asset.impact} Synced live to the shared database in{' '}
              {user.isSandbox ? 'Sandbox Mode' : 'Live Mode'}.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-500 bg-midnight-light p-3 rounded-lg">
            <Smartphone size={14} />
            Instant Order Sync via Shared Ledger
          </div>

          {error && <p className="text-xs text-danger font-medium">{error}</p>}

          <button
            disabled={rwfAmount < 500 || rwfAmount > available || submitting}
            onClick={handleSubmit}
            className="btn-primary w-full py-3.5 text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Executing Order...' : 'Confirm Investment'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const SellAssetModal = ({
  assets,
  isOpen,
  onClose,
  user,
  onSell,
}: {
  assets: Asset[];
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onSell: (assetId: string, units: number) => Promise<void>;
}) => {
  const heldAssets = assets.filter((a) => (user.holdings[a.id] || 0) > 0);
  const [selectedId, setSelectedId] = useState<string>(heldAssets[0]?.id || '');
  const [unitsStr, setUnitsStr] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const first = heldAssets[0];
    if (first) {
      setSelectedId(first.id);
      const owned = user.holdings[first.id] || 0;
      setUnitsStr(String(Math.min(owned, Number((owned * 0.25).toFixed(4)) || owned)));
    } else {
      setSelectedId('');
      setUnitsStr('');
    }
    setError(null);
  }, [isOpen, assets, user.holdings]);

  if (!isOpen) return null;

  const asset = heldAssets.find((a) => a.id === selectedId) || heldAssets[0];
  const ownedUnits = asset ? user.holdings[asset.id] || 0 : 0;
  const units = parseFloat(unitsStr) || 0;
  const proceeds = asset ? Math.round(units * asset.price) : 0;

  const handleSubmit = async () => {
    if (!asset) return;
    setError(null);
    setSubmitting(true);
    try {
      await onSell(asset.id, units);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sell order failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="glass-card max-w-md w-full border border-white/10">
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <ArrowDownLeft className="text-warning" size={20} />
            Sell Asset
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {heldAssets.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-gray-400">You don't hold any assets to sell yet.</p>
            <button onClick={onClose} className="btn-secondary w-full">
              Close
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider mb-1.5 block">
                Your Holding
              </label>
              <select
                value={asset?.id}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedId(nextId);
                  const owned = user.holdings[nextId] || 0;
                  setUnitsStr(String(Number((owned * 0.25).toFixed(4)) || owned));
                }}
                className="w-full bg-midnight-light border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-brand/50"
              >
                {heldAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.ticker} — {a.name} (Held: {user.holdings[a.id]} units)
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-midnight-light p-4 rounded-xl border border-white/5">
              <div className="flex justify-between text-xs text-gray-400 uppercase tracking-wider mb-2">
                <span>Units to Sell</span>
                <span>Owned: {ownedUnits} {asset?.ticker}</span>
              </div>
              <input
                type="number"
                value={unitsStr}
                onChange={(e) => setUnitsStr(e.target.value)}
                className="bg-transparent text-3xl font-bold w-full outline-none text-white"
                placeholder="0"
              />
              <div className="flex gap-2 mt-3">
                {[0.25, 0.5, 0.75, 1].map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setUnitsStr(String(Number((ownedUnits * ratio).toFixed(4))))}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-gray-300"
                  >
                    {ratio * 100}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-400">Estimated Payout</span>
              <span className="font-mono font-bold text-success">
                RWF {proceeds.toLocaleString()}
              </span>
            </div>

            {error && <p className="text-xs text-danger font-medium">{error}</p>}

            <button
              disabled={units <= 0 || units > ownedUnits + 1e-6 || submitting}
              onClick={handleSubmit}
              className="btn-primary w-full py-3.5 text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Selling...' : 'Confirm Sale'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const SendTransferModal = ({
  isOpen,
  onClose,
  user,
  directory,
  initialRecipientId,
  onSend,
}: {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  directory: DirectoryUser[];
  initialRecipientId?: string | null;
  onSend: (toUserId: string, amountRwf: number, note: string) => Promise<void>;
}) => {
  const recipients = directory.filter((u) => u.id !== user.id);
  const [toUserId, setToUserId] = useState<string>(initialRecipientId || recipients[0]?.id || '');
  const [amount, setAmount] = useState<string>('2500');
  const [note, setNote] = useState<string>('Test P2P transfer');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialRecipientId) {
      setToUserId(initialRecipientId);
    } else if (recipients[0]) {
      setToUserId(recipients[0].id);
    }
    setError(null);
  }, [initialRecipientId, isOpen, directory.length]);

  if (!isOpen) return null;

  const rwfAmount = parseFloat(amount) || 0;
  const available = user.isSandbox ? user.sandboxBalance : user.balance;

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onSend(toUserId, rwfAmount, note);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Transfer failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="glass-card max-w-md w-full border border-white/10">
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Send className="text-brand" size={20} />
            Send RWF to Tester
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {recipients.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-sm text-gray-400">No other tester accounts found yet.</p>
            <button onClick={onClose} className="btn-secondary w-full">
              Close
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider mb-1.5 block">
                Recipient
              </label>
              <select
                value={toUserId}
                onChange={(e) => setToUserId(e.target.value)}
                className="w-full bg-midnight-light border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-brand/50"
              >
                {recipients.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.username}) {r.isOnline ? '• Online' : '• Offline'}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-midnight-light p-4 rounded-xl border border-white/5">
              <div className="flex justify-between text-xs text-gray-400 uppercase tracking-wider mb-2">
                <span>Amount (Min 100 RWF)</span>
                <span>Avail: RWF {available.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-gray-500">RWF</span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="bg-transparent text-3xl font-bold w-full outline-none text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider mb-1.5 block">
                Note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={80}
                className="w-full bg-midnight-light border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-brand/50"
                placeholder="Optional note"
              />
            </div>

            {error && <p className="text-xs text-danger font-medium">{error}</p>}

            <button
              disabled={!toUserId || rwfAmount < 100 || rwfAmount > available || submitting}
              onClick={handleSubmit}
              className="btn-primary w-full py-3.5 text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Sending...' : 'Send Instantly'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const JoinPoolModal = ({
  pool,
  isOpen,
  onClose,
  user,
  onJoin,
}: {
  pool: InvestmentPool | null;
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onJoin: (poolId: string, amountRwf: number) => Promise<void>;
}) => {
  const [amount, setAmount] = useState<string>('2000');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [isOpen, pool]);

  if (!isOpen || !pool) return null;

  const rwfAmount = parseFloat(amount) || 0;
  const available = user.isSandbox ? user.sandboxBalance : user.balance;

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onJoin(pool.id, rwfAmount);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not join squad');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="glass-card max-w-md w-full border border-white/10">
        <div className="flex justify-between items-center mb-5">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Sprout className="text-success" size={20} />
              Join {pool.name}
            </h3>
            <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
              <Users size={12} /> {pool.participants} members • Target RWF {pool.targetAmount.toLocaleString()}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-midnight-light p-4 rounded-xl border border-white/5">
            <div className="flex justify-between text-xs text-gray-400 uppercase tracking-wider mb-2">
              <span>Contribution (Min 500 RWF)</span>
              <span>Avail: RWF {available.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-gray-500">RWF</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="bg-transparent text-3xl font-bold w-full outline-none text-white"
              />
            </div>
            <div className="flex gap-2 mt-3">
              {[1000, 2000, 5000, 10000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-gray-300"
                >
                  {preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-danger font-medium">{error}</p>}

          <button
            disabled={rwfAmount < 500 || rwfAmount > available || submitting}
            onClick={handleSubmit}
            className="btn-primary w-full py-3.5 text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Contributing...' : 'Contribute & Sync'}
          </button>
        </div>
      </div>
    </div>
  );
};
