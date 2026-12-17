import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import { MOCK_ASSETS, MOCK_NEWS, MOCK_POOLS } from './src/constants.ts';
import type {
  Asset,
  DatabaseSnapshot,
  DirectoryUser,
  InvestmentPool,
  NewsItem,
  TransactionRecord,
  UserProfile,
} from './src/types.ts';

interface StoredDatabase {
  assets: Asset[];
  pools: InvestmentPool[];
  news: NewsItem[];
  transactions: TransactionRecord[];
  users: Record<string, UserProfile>;
  tickCount: number;
  lastUpdatedAt: string;
}

interface AuthedRequest extends Request {
  userId?: string;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function createDefaultUsers(): Record<string, UserProfile> {
  return {
    tester1: {
      id: 'tester1',
      name: 'Shema A.',
      username: '@shema_invest',
      email: 'armshema86@gmail.com',
      uid: '83749201',
      balance: 50000,
      sandboxBalance: 100000,
      isSandbox: true,
      passedQuiz: false,
      language: 'EN',
      holdings: {
        '1': 1240,
        '3': 2500,
        '2': 800,
        '7': 1500,
      },
      securitySettings: {
        twoFactor: true,
        biometric: false,
        privacyMode: false,
      },
    },
    tester2: {
      id: 'tester2',
      name: 'Aline M.',
      username: '@aline_kigali',
      email: 'aline.tester@youthinvest.rw',
      uid: '94820155',
      balance: 50000,
      sandboxBalance: 100000,
      isSandbox: true,
      passedQuiz: true,
      language: 'EN',
      holdings: {
        '1': 600,
        '5': 40,
        '6': 120,
      },
      securitySettings: {
        twoFactor: true,
        biometric: true,
        privacyMode: false,
      },
    },
  };
}

function createInitialDatabase(): StoredDatabase {
  const now = new Date().toISOString();
  return {
    assets: structuredClone(MOCK_ASSETS),
    pools: structuredClone(MOCK_POOLS),
    news: structuredClone(MOCK_NEWS),
    transactions: [
      {
        id: 'tx-seed-1',
        type: 'Buy',
        userId: 'tester1',
        userName: 'Shema A.',
        assetId: '1',
        assetTicker: 'BK',
        assetName: 'Bank of Kigali',
        amountRwf: 5000,
        units: Number((5000 / 285).toFixed(4)),
        priceAtExecution: 285,
        note: 'Initial portfolio allocation',
        createdAt: now,
      },
      {
        id: 'tx-seed-2',
        type: 'PoolJoin',
        userId: 'tester2',
        userName: 'Aline M.',
        poolId: 'p2',
        poolName: 'Musanze Potato Squad',
        amountRwf: 2500,
        note: 'Joined cooperative pool',
        createdAt: now,
      },
    ],
    users: createDefaultUsers(),
    tickCount: 0,
    lastUpdatedAt: now,
  };
}

function loadDatabase(): StoredDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoredDatabase;
      if (parsed && Array.isArray(parsed.assets) && parsed.users) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read database file, seeding fresh DB:', err);
  }
  const initial = createInitialDatabase();
  saveDatabase(initial);
  return initial;
}

function saveDatabase(database: StoredDatabase) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = path.resolve(DATA_DIR, `db.${process.pid}.tmp.json`);
  fs.writeFileSync(tmpFile, JSON.stringify(database, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

let db: StoredDatabase = loadDatabase();
const sessions = new Map<string, string>(); // token -> userId
const wsClients = new Map<WebSocket, string>(); // ws -> userId

function getConnectionCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const userId of wsClients.values()) {
    counts[userId] = (counts[userId] || 0) + 1;
  }
  return counts;
}

function buildSnapshot(): DatabaseSnapshot {
  const counts = getConnectionCounts();
  const directory: DirectoryUser[] = Object.values(db.users).map((u) => ({
    id: u.id,
    name: u.name,
    username: u.username,
    uid: u.uid,
    isOnline: (counts[u.id] || 0) > 0,
    connections: counts[u.id] || 0,
  }));

  return {
    assets: db.assets,
    pools: db.pools,
    news: db.news,
    transactions: db.transactions.slice(0, 60),
    directory,
    tickCount: db.tickCount,
    lastUpdatedAt: db.lastUpdatedAt,
  };
}

function broadcastDbSync(event?: { kind: string; message: string; actorId?: string }) {
  const snapshot = buildSnapshot();
  for (const [client, userId] of wsClients.entries()) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(
        JSON.stringify({
          type: 'db:sync',
          snapshot,
          me: db.users[userId] || null,
          event,
        })
      );
    }
  }
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const userId = sessions.get(token);
  if (!userId || !db.users[userId]) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.userId = userId;
  next();
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, onlineUsers: wsClients.size, tickCount: db.tickCount });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = req.body as {
      testerPreset?: string;
      email?: string;
      name?: string;
    };

    let targetUser: UserProfile | undefined;

    if (body.testerPreset === 'tester1') {
      targetUser = db.users.tester1;
    } else if (body.testerPreset === 'tester2') {
      targetUser = db.users.tester2;
    } else {
      const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const rawName = typeof body.name === 'string' ? body.name.trim() : '';

      if (!rawEmail && !rawName) {
        res.status(400).json({ error: 'Provide a name or email, or choose Tester 1 / Tester 2.' });
        return;
      }

      targetUser = Object.values(db.users).find(
        (u) =>
          (rawEmail && u.email.toLowerCase() === rawEmail) ||
          (rawName && u.name.toLowerCase() === rawName.toLowerCase())
      );

      if (!targetUser) {
        const id = `user-${crypto.randomBytes(4).toString('hex')}`;
        const displayName = rawName || rawEmail.split('@')[0] || 'Investor';
        const safeHandle = displayName.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 14) || 'investor';
        const uid = String(10000000 + Math.floor(Math.random() * 89999999));

        targetUser = {
          id,
          name: displayName.slice(0, 40),
          username: `@${safeHandle}`,
          email: rawEmail || `${safeHandle}@youthinvest.rw`,
          uid,
          balance: 50000,
          sandboxBalance: 100000,
          isSandbox: true,
          passedQuiz: false,
          language: 'EN',
          holdings: { '1': 100, '3': 200 },
          securitySettings: {
            twoFactor: true,
            biometric: false,
            privacyMode: false,
          },
        };
        db.users[id] = targetUser;
        db.lastUpdatedAt = new Date().toISOString();
        saveDatabase(db);
        broadcastDbSync({ kind: 'user:joined', message: `${targetUser.name} registered in the test room` });
      }
    }

    if (!targetUser) {
      res.status(404).json({ error: 'User account not found' });
      return;
    }

    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, targetUser.id);

    res.json({
      token,
      user: targetUser,
      snapshot: buildSnapshot(),
    });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice('Bearer '.length).trim();
      sessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/state', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = db.users[req.userId!];
    res.json({
      user,
      snapshot: buildSnapshot(),
    });
  });

  app.patch('/api/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = db.users[req.userId!];
    const body = req.body as Partial<UserProfile>;

    if (typeof body.name === 'string') {
      const trimmed = body.name.trim().slice(0, 40);
      if (trimmed.length > 0) {
        user.name = trimmed;
      }
    }
    if (typeof body.isSandbox === 'boolean') {
      user.isSandbox = body.isSandbox;
    }
    if (typeof body.passedQuiz === 'boolean') {
      user.passedQuiz = body.passedQuiz;
    }
    if (body.language === 'EN' || body.language === 'RW' || body.language === 'FR') {
      user.language = body.language;
    }
    if (body.securitySettings && typeof body.securitySettings === 'object') {
      if (typeof body.securitySettings.twoFactor === 'boolean') {
        user.securitySettings.twoFactor = body.securitySettings.twoFactor;
      }
      if (typeof body.securitySettings.biometric === 'boolean') {
        user.securitySettings.biometric = body.securitySettings.biometric;
      }
      if (typeof body.securitySettings.privacyMode === 'boolean') {
        user.securitySettings.privacyMode = body.securitySettings.privacyMode;
      }
    }

    db.lastUpdatedAt = new Date().toISOString();
    saveDatabase(db);
    broadcastDbSync({ kind: 'profile', message: `${user.name} updated profile settings`, actorId: user.id });
    res.json({ user, snapshot: buildSnapshot() });
  });

  app.post('/api/trades/buy', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = db.users[req.userId!];
    const body = req.body as { assetId?: string; amountRwf?: number };
    const assetId = typeof body.assetId === 'string' ? body.assetId : '';
    const amountRwf = Number(body.amountRwf);

    const asset = db.assets.find((a) => a.id === assetId);
    if (!asset) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }
    if (!Number.isFinite(amountRwf) || amountRwf < 500) {
      res.status(400).json({ error: 'Minimum investment is 500 RWF' });
      return;
    }
    if (asset.risk === 'High' && !user.passedQuiz) {
      res.status(403).json({ error: 'Pass the Risk Shield Quiz before buying high-risk assets' });
      return;
    }

    const activeBalance = user.isSandbox ? user.sandboxBalance : user.balance;
    if (activeBalance < amountRwf) {
      res.status(400).json({ error: 'Insufficient balance for this purchase' });
      return;
    }

    const units = Number((amountRwf / asset.price).toFixed(4));
    if (user.isSandbox) {
      user.sandboxBalance = Math.round((user.sandboxBalance - amountRwf) * 100) / 100;
    } else {
      user.balance = Math.round((user.balance - amountRwf) * 100) / 100;
    }
    user.holdings[asset.id] = Number(((user.holdings[asset.id] || 0) + units).toFixed(4));

    // Slight real-time market demand nudge
    const nudgePct = clamp((amountRwf / 100000) * 0.4, 0.05, 0.8);
    asset.price = Math.max(10, Math.round((asset.price * (1 + nudgePct / 100)) * 100) / 100);
    asset.change24h = Number((asset.change24h + nudgePct).toFixed(2));
    asset.sparkline = [...asset.sparkline.slice(-9), { value: asset.price }];

    const tx: TransactionRecord = {
      id: `tx-${crypto.randomBytes(6).toString('hex')}`,
      type: 'Buy',
      userId: user.id,
      userName: user.name,
      assetId: asset.id,
      assetTicker: asset.ticker,
      assetName: asset.name,
      amountRwf,
      units,
      priceAtExecution: asset.price,
      note: user.isSandbox ? 'Sandbox order' : 'Live order',
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(tx);
    db.lastUpdatedAt = new Date().toISOString();
    saveDatabase(db);

    const msg = `${user.name} bought ${units} ${asset.ticker} (RWF ${amountRwf.toLocaleString()})`;
    broadcastDbSync({ kind: 'trade', message: msg, actorId: user.id });

    res.json({ user, transaction: tx, snapshot: buildSnapshot() });
  });

  app.post('/api/trades/sell', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = db.users[req.userId!];
    const body = req.body as { assetId?: string; units?: number };
    const assetId = typeof body.assetId === 'string' ? body.assetId : '';
    const units = Number(body.units);

    const asset = db.assets.find((a) => a.id === assetId);
    if (!asset) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }
    const ownedUnits = user.holdings[asset.id] || 0;
    if (!Number.isFinite(units) || units <= 0) {
      res.status(400).json({ error: 'Enter a valid unit quantity to sell' });
      return;
    }
    if (units > ownedUnits + 1e-6) {
      res.status(400).json({ error: `You only hold ${ownedUnits} ${asset.ticker}` });
      return;
    }

    const soldUnits = Math.min(units, ownedUnits);
    const proceedsRwf = Math.round(soldUnits * asset.price);
    const remaining = Number((ownedUnits - soldUnits).toFixed(4));
    if (remaining <= 0.0001) {
      delete user.holdings[asset.id];
    } else {
      user.holdings[asset.id] = remaining;
    }

    if (user.isSandbox) {
      user.sandboxBalance += proceedsRwf;
    } else {
      user.balance += proceedsRwf;
    }

    const nudgePct = clamp((proceedsRwf / 100000) * 0.4, 0.05, 0.8);
    asset.price = Math.max(10, Math.round((asset.price * (1 - nudgePct / 100)) * 100) / 100);
    asset.change24h = Number((asset.change24h - nudgePct).toFixed(2));
    asset.sparkline = [...asset.sparkline.slice(-9), { value: asset.price }];

    const tx: TransactionRecord = {
      id: `tx-${crypto.randomBytes(6).toString('hex')}`,
      type: 'Sell',
      userId: user.id,
      userName: user.name,
      assetId: asset.id,
      assetTicker: asset.ticker,
      assetName: asset.name,
      amountRwf: proceedsRwf,
      units: soldUnits,
      priceAtExecution: asset.price,
      note: user.isSandbox ? 'Sandbox sell' : 'Live sell',
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(tx);
    db.lastUpdatedAt = new Date().toISOString();
    saveDatabase(db);

    const msg = `${user.name} sold ${soldUnits} ${asset.ticker} for RWF ${proceedsRwf.toLocaleString()}`;
    broadcastDbSync({ kind: 'trade', message: msg, actorId: user.id });

    res.json({ user, transaction: tx, snapshot: buildSnapshot() });
  });

  app.post('/api/transfers/send', requireAuth, (req: AuthedRequest, res: Response) => {
    const sender = db.users[req.userId!];
    const body = req.body as { toUserId?: string; amountRwf?: number; note?: string };
    const toUserId = typeof body.toUserId === 'string' ? body.toUserId : '';
    const amountRwf = Number(body.amountRwf);
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 80) : '';

    if (!toUserId || toUserId === sender.id) {
      res.status(400).json({ error: 'Select another tester to transfer RWF to' });
      return;
    }
    const recipient = db.users[toUserId];
    if (!recipient) {
      res.status(404).json({ error: 'Recipient account not found' });
      return;
    }
    if (!Number.isFinite(amountRwf) || amountRwf < 100) {
      res.status(400).json({ error: 'Minimum transfer is 100 RWF' });
      return;
    }

    const activeBalance = sender.isSandbox ? sender.sandboxBalance : sender.balance;
    if (activeBalance < amountRwf) {
      res.status(400).json({ error: 'Insufficient balance for transfer' });
      return;
    }

    if (sender.isSandbox) {
      sender.sandboxBalance -= amountRwf;
      recipient.sandboxBalance += amountRwf;
    } else {
      sender.balance -= amountRwf;
      recipient.balance += amountRwf;
    }

    const tx: TransactionRecord = {
      id: `tx-${crypto.randomBytes(6).toString('hex')}`,
      type: 'Transfer',
      userId: sender.id,
      userName: sender.name,
      targetUserId: recipient.id,
      targetUserName: recipient.name,
      amountRwf,
      note: note || 'P2P instant transfer',
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(tx);
    db.lastUpdatedAt = new Date().toISOString();
    saveDatabase(db);

    const msg = `${sender.name} sent RWF ${amountRwf.toLocaleString()} to ${recipient.name}`;
    broadcastDbSync({ kind: 'transfer', message: msg, actorId: sender.id });

    res.json({ user: sender, transaction: tx, snapshot: buildSnapshot() });
  });

  app.post('/api/pools/join', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = db.users[req.userId!];
    const body = req.body as { poolId?: string; amountRwf?: number };
    const poolId = typeof body.poolId === 'string' ? body.poolId : '';
    const amountRwf = Number(body.amountRwf);

    const pool = db.pools.find((p) => p.id === poolId);
    if (!pool) {
      res.status(404).json({ error: 'Investment pool not found' });
      return;
    }
    if (!Number.isFinite(amountRwf) || amountRwf < 500) {
      res.status(400).json({ error: 'Minimum squad contribution is 500 RWF' });
      return;
    }
    const activeBalance = user.isSandbox ? user.sandboxBalance : user.balance;
    if (activeBalance < amountRwf) {
      res.status(400).json({ error: 'Insufficient balance for squad contribution' });
      return;
    }

    if (user.isSandbox) {
      user.sandboxBalance -= amountRwf;
    } else {
      user.balance -= amountRwf;
    }
    pool.currentAmount += amountRwf;
    pool.participants += 1;

    const tx: TransactionRecord = {
      id: `tx-${crypto.randomBytes(6).toString('hex')}`,
      type: 'PoolJoin',
      userId: user.id,
      userName: user.name,
      poolId: pool.id,
      poolName: pool.name,
      amountRwf,
      note: 'Squad pool contribution',
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(tx);
    db.lastUpdatedAt = new Date().toISOString();
    saveDatabase(db);

    const msg = `${user.name} contributed RWF ${amountRwf.toLocaleString()} to ${pool.name}`;
    broadcastDbSync({ kind: 'pool', message: msg, actorId: user.id });

    res.json({ user, transaction: tx, snapshot: buildSnapshot() });
  });

  app.post('/api/market/simulate', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = db.users[req.userId!];
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to run AI market simulations.',
      });
      return;
    }

    const body = req.body as { scenario?: string };
    const scenario =
      typeof body.scenario === 'string' && body.scenario.trim().length > 0
        ? body.scenario.trim().slice(0, 140)
        : 'Normal Rwanda Stock Exchange daily trading session with mixed sector momentum';

    const assetBrief = db.assets
      .map((a) => `${a.ticker} (${a.name}, ${a.category}, current price ${a.price} RWF, 24h ${a.change24h}%)`)
      .join('; ');

    try {
      let interaction: { output_text?: string } | null = null;
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          interaction = await ai.interactions.create({
            model: 'gemini-4-hydrogen',
            system_instruction:
              'You are the Rwanda Stock Exchange (RSE) & CMA real-time market simulator engine. ' +
              'Given the current assets and a market scenario, produce realistic percentage moves (-6.5 to +6.5) for 3 to 5 of the provided tickers and one concise breaking financial news update for Rwandan micro-investors. ' +
              'Keep titles crisp and realistic.',
            input: `Scenario: ${scenario}\nCurrent Assets: ${assetBrief}`,
            generation_config: { thinking_level: 'low' },
            stream: false,
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  headline: { type: 'string' },
                  source: { type: 'string' },
                  summary: { type: 'string' },
                  moves: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        ticker: { type: 'string' },
                        deltaPercent: { type: 'number' },
                      },
                      required: ['ticker', 'deltaPercent'],
                    },
                  },
                },
                required: ['headline', 'source', 'summary', 'moves'],
              },
            },
          });
          break;
        } catch (err: unknown) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient = msg.includes('503') || msg.includes('high demand') || msg.includes('UNAVAILABLE');
          if (!isTransient || attempt === 2) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
        }
      }

      if (!interaction) {
        throw lastErr || new Error('Gemini interaction failed');
      }

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty market simulation response.' });
        return;
      }

      const sim = JSON.parse(rawText) as {
        headline: string;
        source: string;
        summary: string;
        moves: { ticker: string; deltaPercent: number }[];
      };

      const appliedMoves: string[] = [];
      for (const move of sim.moves || []) {
        const asset = db.assets.find(
          (a) => a.ticker.toUpperCase() === String(move.ticker || '').toUpperCase()
        );
        if (!asset) continue;
        const pct = clamp(Number(move.deltaPercent) || 0, -8, 8);
        asset.price = Math.max(20, Math.round((asset.price * (1 + pct / 100)) * 100) / 100);
        asset.change24h = Number(clamp(asset.change24h + pct, -25, 25).toFixed(2));
        asset.sparkline = [...asset.sparkline.slice(-9), { value: asset.price }];
        appliedMoves.push(`${asset.ticker} ${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`);
      }

      const newsItem: NewsItem = {
        id: `news-${crypto.randomBytes(5).toString('hex')}`,
        title: String(sim.headline || 'RSE Live Market Update').slice(0, 120),
        source: String(sim.source || 'RSE Live Feed').slice(0, 40),
        time: 'Just now',
        image: 'https://images.unsplash.com/photo-1611974714658-058e11ee5d46?auto=format&fit=crop&q=80&w=400',
        summary: String(sim.summary || '').slice(0, 260),
      };
      db.news.unshift(newsItem);
      db.news = db.news.slice(0, 25);

      db.tickCount += 1;
      db.lastUpdatedAt = new Date().toISOString();

      const tx: TransactionRecord = {
        id: `tx-${crypto.randomBytes(6).toString('hex')}`,
        type: 'MarketTick',
        userId: user.id,
        userName: user.name,
        amountRwf: 0,
        note: `${newsItem.title} (${appliedMoves.join(', ') || 'Market steady'})`,
        createdAt: db.lastUpdatedAt,
      };
      db.transactions.unshift(tx);
      saveDatabase(db);

      const msg = `AI Market Pulse: ${newsItem.title}`;
      broadcastDbSync({ kind: 'market', message: msg, actorId: user.id });

      res.json({
        simulation: { ...sim, appliedMoves },
        newsItem,
        snapshot: buildSnapshot(),
      });
    } catch (err: unknown) {
      console.error('Gemini market simulation error:', err);
      const message = err instanceof Error ? err.message : 'Failed to run Gemini market simulation.';
      const status = message.includes('403') || message.includes('PERMISSION_DENIED')
        ? 403
        : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
        ? 429
        : 502;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/db/reset', requireAuth, (req: AuthedRequest, res: Response) => {
    const actor = db.users[req.userId!];
    const fresh = createInitialDatabase();
    // Preserve any custom users created during the test session with reset balances
    for (const [id, existing] of Object.entries(db.users)) {
      if (!fresh.users[id]) {
        fresh.users[id] = {
          ...existing,
          balance: 50000,
          sandboxBalance: 100000,
          holdings: { '1': 100, '3': 200 },
        };
      }
    }
    db = fresh;
    saveDatabase(db);

    const msg = `${actor.name} reset the shared test database`;
    broadcastDbSync({ kind: 'reset', message: msg, actorId: actor.id });
    res.json({ user: db.users[actor.id], snapshot: buildSnapshot() });
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const token = reqUrl.searchParams.get('token') || '';
      const userId = sessions.get(token);

      if (!userId || !db.users[userId]) {
        ws.close(4001, 'Unauthorized');
        return;
      }

      wsClients.set(ws, userId);

      // Send initial full database snapshot & user profile to newly connected client
      ws.send(
        JSON.stringify({
          type: 'init',
          snapshot: buildSnapshot(),
          me: db.users[userId],
        })
      );

      // Notify all connected clients of updated online presence
      broadcastDbSync({
        kind: 'presence',
        message: `${db.users[userId].name} is online`,
        actorId: userId,
      });

      ws.on('close', () => {
        const leftUserId = wsClients.get(ws);
        wsClients.delete(ws);
        if (leftUserId && db.users[leftUserId]) {
          broadcastDbSync({
            kind: 'presence',
            message: `${db.users[leftUserId].name} went offline`,
            actorId: leftUserId,
          });
        }
      });

      ws.on('error', () => {
        wsClients.delete(ws);
      });
    } catch {
      ws.close(4000, 'Connection error');
    }
  });

  // Periodic keepalive ping so proxies/Cloud Run don't drop idle WebSockets
  setInterval(() => {
    for (const client of wsClients.keys()) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 25000);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`YouthInvest real-time server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
