import { useState, useEffect } from 'react';
import { firstValueFrom } from 'rxjs';
import { filter as rxFilter } from 'rxjs/operators';
import type { Wallet } from '@midnight-ntwrk/wallet-api';
import ProposalList from './components/ProposalList';
import CreateProposal from './components/CreateProposal';
import { VotingService } from './services/VotingServiceSimple';

function App() {
  console.log('🚀 App component rendering...');
  
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [address, setAddress] = useState<string>('');
  const [balance, setBalance] = useState<string>('');
  const [balanceDebug, setBalanceDebug] = useState<string>('');
  const [indexerUriUsed, setIndexerUriUsed] = useState<string | null>(null);
  const [testIndexerUrl, setTestIndexerUrl] = useState<string>('');
  const [testIndexerResult, setTestIndexerResult] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [stateSubscription, setStateSubscription] = useState<any>(null);
  const [votingService, setVotingService] = useState<VotingService | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [appError, setAppError] = useState<Error | null>(null);

  // Global error boundary
  useEffect(() => {
    const errorHandler = (e: ErrorEvent) => {
      console.error('Global error caught:', e.error);
      setAppError(e.error);
    };
    window.addEventListener('error', errorHandler);
    return () => window.removeEventListener('error', errorHandler);
  }, []);

  if (appError) {
    return (
      <div style={{ padding: '2rem', color: 'white', background: '#1a1a2e' }}>
        <h1>❌ Application Error</h1>
        <pre style={{ background: '#16213e', padding: '1rem', borderRadius: '8px', overflow: 'auto' }}>
          {appError.message}
          {'\n\n'}
          {appError.stack}
        </pre>
      </div>
    );
  }

  // Initialize voting service once wallet is connected
  useEffect(() => {
    if (wallet) {
      try {
        const service = new VotingService(wallet);
        setVotingService(service);
      } catch (err) {
        console.error('Failed to initialize voting service:', err);
        setError('Failed to initialize voting service');
      }
    }
  }, [wallet]);

  // Fetch balance when wallet or address changes
  useEffect(() => {
    const fetchBalance = async (api: any) => {
      try {
        setBalanceDebug('attempting balance lookup');
        // Try common balance methods
        if (!api) return;
        if (typeof api.getBalance === 'function') {
          const b = await api.getBalance();
          setBalance(String(b ?? ''));
          setBalanceDebug('getBalance() returned');
          return;
        }
        if (typeof api.getBalances === 'function') {
          const b = await api.getBalances();
          setBalance(JSON.stringify(b));
          return;
        }
        if (typeof api.getAvailableBalance === 'function') {
          const b = await api.getAvailableBalance();
          setBalance(String(b ?? ''));
          return;
        }

  // Try reading from state
        if (typeof api.state === 'function') {
          try {
            const st = await api.state();
                if (st) {
                  if (st.balance !== undefined) { setBalance(String(st.balance)); return; }
                  if (st.availableBalance !== undefined) { setBalance(String(st.availableBalance)); return; }
                  if (st.balances) {
                    try {
                      // Normalize balances which may be Map, object or array-like
                      const entries: Array<[string, any]> = [];
                      if (typeof st.balances.entries === 'function') {
                        // Map-like
                        for (const [k, v] of st.balances.entries()) entries.push([k, v]);
                      } else if (Array.isArray(st.balances)) {
                        for (const it of st.balances) {
                          if (Array.isArray(it) && it.length >= 2) entries.push([String(it[0]), it[1]]);
                          else if (it && typeof it === 'object' && it.unit) entries.push([it.unit, it.quantity ?? it.amount ?? 0]);
                        }
                      } else if (typeof st.balances === 'object') {
                        for (const k of Object.keys(st.balances)) entries.push([k, (st.balances as any)[k]]);
                      }

                      // Heuristic: prefer native token key if present, else pick the entry with largest numeric quantity
                      let selected: { key: string; qty: bigint } | null = null;
                      for (const [k, v] of entries) {
                        let qty: bigint = 0n;
                        if (typeof v === 'bigint') qty = v;
                        else if (typeof v === 'number') qty = BigInt(Math.floor(v));
                        else if (typeof v === 'string' && /^\d+$/.test(v)) qty = BigInt(v);
                        else if (v && typeof v === 'object') {
                          // try common shapes { quantity } or { amount }
                          if (v.quantity !== undefined && typeof v.quantity === 'string' && /^\d+$/.test(v.quantity)) qty = BigInt(v.quantity);
                          else if (v.amount !== undefined && typeof v.amount === 'string' && /^\d+$/.test(v.amount)) qty = BigInt(v.amount);
                        }

                        // Choose native-looking keys: empty, 'lovelace', 'native', keys containing 'mn_shield' or similar
                        const nativeLike = k === '' || k === 'lovelace' || k.toLowerCase().includes('lovelace') || k.toLowerCase().includes('native') || k.startsWith('mn_') || k.startsWith('mn_shield');
                        if (nativeLike && qty > 0n) {
                          selected = { key: k, qty };
                          break;
                        }
                        if (!selected || qty > selected.qty) selected = { key: k, qty };
                      }

                      if (selected && selected.qty !== undefined) {
                        // Treat quantity as lovelace-like units (1 ADA = 1e6 lovelace) if large
                        const lovelace = selected.qty;
                        const ada = Number(lovelace) / 1e6;
                        setBalance(`${ada.toFixed(6)} ADA`);
                        return;
                      }
                      // fallback: stringify
                      setBalance(JSON.stringify(st.balances));
                      return;
                    } catch (e) {
                      console.warn('Failed to parse state.balances', e);
                    }
                  }
                }
          } catch (e) {
            console.warn('Failed to read wallet state for balance', e);
          }
        }

        // Try Midnight-specific balance methods
        if (typeof api.balanceTransaction === 'function') {
          try {
            // Try calling balanceTransaction with several common argument shapes
            const tryVariants = async () => {
              const variants: any[] = [
                [],
                [address],
                [{ address }],
                [{ addresses: [address] }],
                [{ addresses: address ? [address] : [] }],
              ];

              // Also try a minimal transaction skeleton object that implements serialize()
              const skeleton = {
                inputs: [],
                outputs: [],
                serialize() { return new Uint8Array([]); },
                toBytes() { return new Uint8Array([]); }
              };
              variants.push([skeleton]);

              for (const args of variants) {
                try {
                  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                  // @ts-ignore
                  const r = await api.balanceTransaction(...args);
                  if (r !== undefined && r !== null) return r;
                } catch (inner) {
                  // ignore and continue
                }
              }
              return null;
            };
            const r = await tryVariants();
            if (typeof r === 'string') { setBalance(r); return; }
            if (r && typeof r === 'object') { setBalance(JSON.stringify(r)); return; }
          } catch (e) {
            console.warn('balanceTransaction failed', e);
          }
        }
        if (typeof api.balanceAndProveTransaction === 'function') {
          try {
            const tryVariants = async () => {
              const variants: any[] = [
                [],
                [address],
                [{ address }],
                [{ addresses: [address] }],
                [{ addresses: address ? [address] : [] }],
              ];
              const skeleton = {
                inputs: [],
                outputs: [],
                serialize() { return new Uint8Array([]); },
                toBytes() { return new Uint8Array([]); }
              };
              variants.push([skeleton]);

              for (const args of variants) {
                try {
                  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                  // @ts-ignore
                  const r = await api.balanceAndProveTransaction(...args);
                  if (r !== undefined && r !== null) return r;
                } catch (inner) {
                  // ignore and continue
                }
              }
              return null;
            };
            const r = await tryVariants();
            if (typeof r === 'string') { setBalance(r); return; }
            if (r && typeof r === 'object') { setBalance(JSON.stringify(r)); return; }
          } catch (e) {
            console.warn('balanceAndProveTransaction failed', e);
          }
        }

        // --- Midnight-native indexer fallback ---
        // Try to get an indexer URI from the wallet (serviceUriConfig) or from env
        const tryGetIndexerUri = async (): Promise<string | null> => {
          try {
            if (typeof api.serviceUriConfig === 'function') {
              try {
                const cfg = await api.serviceUriConfig();
                if (cfg) {
                  // some builds call it indexerUri or indexerUrl
                  return cfg.indexerUri || cfg.indexerUrl || cfg.indexer || null;
                }
              } catch (e) {
                // serviceUriConfig may require explicit dapp authorization, ignore failures
                console.debug('serviceUriConfig unavailable or unauthorized', e);
              }
            }
          } catch (e) {
            console.debug('serviceUriConfig check failed', e);
          }
          // Vite env fallback (set VITE_MIDNIGHT_INDEXER_URL in .env if you have a public indexer)
          try {
            // import.meta typing in TSX - cast to any
            const env = (import.meta as any).env || {};
            if (env.VITE_MIDNIGHT_INDEXER_URL) return env.VITE_MIDNIGHT_INDEXER_URL;
          } catch (e) {
            // ignore
          }
          return null;
        };

        const formatAda = (lovelaceBigInt: bigint) => {
          const ada = Number(lovelaceBigInt) / 1e6;
          return `${ada.toFixed(6)} ADA`;
        };

        const fetchIndexerBalance = async (indexerBase: string, addr: string) => {
          try {
            if (!indexerBase) return null;
            const base = indexerBase.replace(/\/$/, '');
            // Try a few common endpoint shapes used by Midnight: /utxo-by-addresses?addresses=<addr>
            const candidates = [
              `${base}/utxo-by-addresses?addresses=${encodeURIComponent(addr)}`,
              `${base}/utxo-by-addresses/${encodeURIComponent(addr)}`,
              `${base}/utxo-by-addresses?address=${encodeURIComponent(addr)}`,
              `${base}/utxos/by-addresses?addresses=${encodeURIComponent(addr)}`,
            ];

            let res: Response | null = null;
            let jsonBody: any = null;
            for (const url of candidates) {
              try {
                res = await fetch(url, { method: 'GET' });
                if (res && res.ok) {
                  jsonBody = await res.json();
                  break;
                }
              } catch (e) {
                // try next candidate
              }
            }

            if (!jsonBody) return null;

            // The indexer may return either an array of utxos or an object { utxos: [...] }
            let utxos: any[] = [];
            if (Array.isArray(jsonBody)) utxos = jsonBody;
            else if (Array.isArray(jsonBody.utxos)) utxos = jsonBody.utxos;
            else if (Array.isArray(jsonBody.data)) utxos = jsonBody.data;
            else if (Array.isArray(jsonBody.items)) utxos = jsonBody.items;
            else {
              // try to detect an object that looks like a map of utxos
              const maybe = Object.values(jsonBody).find((v: any) => Array.isArray(v));
              if (maybe) utxos = maybe;
            }

            if (!utxos || utxos.length === 0) return null;

            // Try to determine native token id if wallet exposes helper
            let nativeId: string | null = null;
            try {
              if (typeof api.nativeToken === 'function') {
                const nt = await api.nativeToken();
                if (nt && typeof nt === 'string') nativeId = nt;
              } else if (api.nativeToken && typeof api.nativeToken === 'string') nativeId = api.nativeToken;
            } catch (e) {
              // ignore
            }

            // Sum lovelace or native token amounts
            let lovelaceTotal = 0n;
            let nativeTotal = 0n;

            for (const u of utxos) {
              // support several shapes
              // shape A: { value: { coins: '123', assets: { '<assetId>': '5' } } }
              // shape B: [<txHash>, { value: { coins: '123', assets: {...} } } ]
              let value = u.value || (Array.isArray(u) && u[1] && u[1].value) || null;
              if (!value && u.output && u.output.value) value = u.output.value;
              if (!value) continue;

              // coins may be string or number
              if (value.coins !== undefined) {
                try { lovelaceTotal += BigInt(value.coins); } catch { /* ignore */ }
              } else if (value.coin !== undefined) {
                try { lovelaceTotal += BigInt(value.coin); } catch { /* ignore */ }
              }

              // assets map
              const assets = value.assets || value.assetsById || value.multiAsset || null;
              if (assets && nativeId) {
                // assets may be object map of assetId -> amount (string)
                if (typeof assets.get === 'function') {
                  // Map-like
                  const v = assets.get(nativeId);
                  if (v !== undefined) {
                    try { nativeTotal += BigInt(v); } catch { }
                  }
                } else if (typeof assets === 'object') {
                  const v = assets[nativeId] ?? assets[nativeId.toLowerCase()];
                  if (v !== undefined) {
                    try { nativeTotal += BigInt(v); } catch { }
                  }
                }
              }
            }

            if (nativeId && nativeTotal > 0n) return { type: 'native', amount: nativeTotal, nativeId };
            if (lovelaceTotal > 0n) return { type: 'lovelace', amount: lovelaceTotal };
            return null;
          } catch (e) {
            console.debug('Indexer query failed', e);
            return null;
          }
        };

        try {
          const indexerUri = await tryGetIndexerUri();
          setIndexerUriUsed(indexerUri || null);
          if (indexerUri) setBalanceDebug(`attempting indexer ${indexerUri}`);
          if (indexerUri) {
            const idx = await fetchIndexerBalance(indexerUri, address);
            if (idx) {
              if (idx.type === 'native') {
                // attempt to format using native token decimals not known -> show raw
                setBalance(`${idx.amount.toString()} (${idx.nativeId})`);
                setBalanceDebug('indexer returned native amount');
                return;
              }
              if (idx.type === 'lovelace') {
                setBalance(formatAda(idx.amount));
                setBalanceDebug('indexer returned lovelace amount');
                return;
              }
            }
          }
        } catch (e) {
          console.debug('Indexer fallback failed', e);
        }

        // No balance found
        setBalance('—');
        setBalanceDebug('no balance found');
      } catch (e) {
        console.warn('Balance retrieval failed:', e);
        setBalance('—');
      }
    };

    if (wallet) fetchBalance(wallet);
    else setBalance('');
  }, [wallet, address]);

  const [copySuccess, setCopySuccess] = useState<string>('');
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopySuccess('Copied');
      setTimeout(() => setCopySuccess(''), 2000);
    } catch (e) {
      console.warn('Copy failed', e);
      setCopySuccess('Failed');
      setTimeout(() => setCopySuccess(''), 2000);
    }
  };

  const connectWallet = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Wait briefly for the extension to inject its globals (injection can be async)
      const w = window as any;

      const waitForInjection = async (timeout = 3000, interval = 200) => {
        const start = Date.now();
        while (Date.now() - start < timeout) {
          if (w.cardano || w.lace || w.midnight) return true;
          // eslint-disable-next-line no-await-in-loop
          await new Promise((r) => setTimeout(r, interval));
        }
        return Boolean(w.cardano || w.lace || w.midnight);
      };

      const injected = await waitForInjection(3000, 200);
      if (!injected) {
        throw new Error('Lace wallet not found. Make sure the Lace extension is installed and that site access is enabled for this page (Extensions -> Lace -> Site access). Then refresh the page.');
      }

      // Resolve enable function from the common possible injection points
      let enableFn: (() => Promise<any>) | null = null;
      if (w.cardano && w.cardano.lace && typeof w.cardano.lace.enable === 'function') {
        enableFn = () => w.cardano.lace.enable();
      } else if (w.midnight && w.midnight.mnLace && typeof w.midnight.mnLace.enable === 'function') {
        // Midnight-specific injection (mnLace)
        enableFn = () => w.midnight.mnLace.enable();
      } else if (w.lace && typeof w.lace.enable === 'function') {
        // some versions may expose a top-level `window.lace`
        enableFn = () => w.lace.enable();
      } else if (w.cardano && typeof w.cardano.enable === 'function') {
        // generic Cardano wallet injection exposing `enable` directly
        enableFn = () => w.cardano.enable();
      }

      if (!enableFn) {
        // Provide a helpful diagnostic message listing detected keys under window.cardano
        const keys = w.cardano ? Object.keys(w.cardano).join(', ') : '(none)';
        throw new Error(`Lace wallet not found. Detected window.cardano keys: ${keys}. Ensure Lace is installed and site access is enabled.`);
      }

      // Request wallet connection (Lace / Midnight implement the Cardano wallet API)
      let walletAPI = await enableFn();

      // Some injections return nothing from enable() (they expose API on window),
      // so fall back to the injected object if enable() didn't return an API.
      if (!walletAPI) {
        if (w.cardano && w.cardano.lace) walletAPI = w.cardano.lace;
        else if (w.midnight && w.midnight.mnLace) walletAPI = w.midnight.mnLace;
        else if (w.lace) walletAPI = w.lace;
      }

      if (walletAPI) {
        setWallet(walletAPI as Wallet);

        // Quick debug probe: try to read serviceUriConfig() and nativeToken() immediately
        // and log results to the console for troubleshooting (may require DApp authorization).
        (async () => {
          try {
            if (typeof walletAPI.serviceUriConfig === 'function') {
              try {
                const cfg = await walletAPI.serviceUriConfig();
                // show what the wallet offers (indexerUri/indexerUrl/indexer)
                console.info('mnLace.serviceUriConfig ->', cfg);
                if (cfg) {
                  const maybe = cfg.indexerUri || cfg.indexerUrl || cfg.indexer || null;
                  if (maybe) setIndexerUriUsed(maybe);
                }
              } catch (e) {
                console.debug('serviceUriConfig probe failed (might require authorization):', e);
              }
            }
          } catch (e) {
            console.debug('serviceUriConfig check error', e);
          }
          try {
            if (typeof walletAPI.nativeToken === 'function') {
              try {
                const nt = await walletAPI.nativeToken();
                console.info('mnLace.nativeToken ->', nt);
              } catch (e) {
                console.debug('nativeToken probe failed:', e);
              }
            }
          } catch (e) {
            console.debug('nativeToken check error', e);
          }
        })();

        // Try a number of common methods to retrieve addresses from different wallet APIs
        const tryGetAddresses = async (api: any): Promise<string[] | null> => {
          try {
            if (typeof api.getUsedAddresses === 'function') {
              const r = await api.getUsedAddresses();
              return Array.isArray(r) ? r : [r];
            }
            if (typeof api.getAddresses === 'function') {
              const r = await api.getAddresses();
              return Array.isArray(r) ? r : [r];
            }
            if (typeof api.getChangeAddress === 'function') {
              const r = await api.getChangeAddress();
              return Array.isArray(r) ? r : [r];
            }
            if (typeof api.getAddress === 'function') {
              const r = await api.getAddress();
              return Array.isArray(r) ? r : [r];
            }
            if (typeof api.getRewardAddresses === 'function') {
              const r = await api.getRewardAddresses();
              return Array.isArray(r) ? r : [r];
            }
            if (typeof api.getAccounts === 'function') {
              const r = await api.getAccounts();
              // getAccounts may return array of objects {address}
              if (Array.isArray(r)) {
                return r.map((x: any) => (typeof x === 'string' ? x : x.address || x[0])).filter(Boolean);
              }
            }
            // As a last resort, some wallet APIs expose a `state()` method with nested info
            if (typeof api.state === 'function') {
              try {
                // state() can return either a Promise/object or an RxJS Observable (mnLace wallets)
                let st: any;
                const maybe = api.state();
                if (maybe && typeof maybe.pipe === 'function') {
                  // Wait until wallet reports synced === true before reading state
                  try {
                    setIsSyncing(true);
                    st = await firstValueFrom(maybe.pipe(rxFilter((s: any) => s?.syncProgress?.synced === true)));
                  } catch (e) {
                    // If waiting for sync fails or takes too long, fall back to first emission
                    try {
                      st = await firstValueFrom(maybe);
                    } catch (e2) {
                      console.warn('Failed to read observable wallet state', e2);
                    }
                  } finally {
                    setIsSyncing(false);
                  }
                } else {
                  // Promise or sync object
                  st = await maybe;
                }
                // If the state includes explicit address fields prefer them
                if (st) {
                  if (typeof st.address === 'string' && st.address.length > 0) return [st.address];
                  if (typeof st.addressLegacy === 'string' && st.addressLegacy.length > 0) return [st.addressLegacy];
                }

                // recursively search for a plausible Cardano or Midnight address string in the state
                const seen = new Set<any>();
                const addrRegex = /^(addr1|addr_test1|mn_shield-|mn_)/;
                const findString = (obj: any): string | null => {
                  if (!obj || typeof obj !== 'object') return null;
                  if (seen.has(obj)) return null;
                  seen.add(obj);
                  for (const k of Object.keys(obj)) {
                    const v = obj[k];
                    if (typeof v === 'string') {
                      if (addrRegex.test(v)) return v;
                      if (v.length > 40) return v; // fallback: long string
                    }
                    if (typeof v === 'object') {
                      const found = findString(v);
                      if (found) return found;
                    }
                  }
                  return null;
                };
                const found = findString(st);
                if (found) return [found];
              } catch (e) {
                console.warn('Failed to read wallet state for address extraction', e);
              }
            }
          } catch (e) {
            console.warn('Address retrieval failed for method on wallet API:', e);
          }
          return null;
        };

        const addresses = await tryGetAddresses(walletAPI);
        if (addresses && addresses.length > 0) {
          const walletAddress = addresses[0];
          setAddress(walletAddress);
          console.log('Wallet connected:', walletAddress);
          
          // Set the user address in VotingService so it can track which user is voting
          if (votingService) {
            votingService.setUserAddress(walletAddress);
          }
        } else {
          throw new Error('No accounts found. Please create an account in Lace/Midnight wallet.');
        }

        // If the wallet exposes a state() observable, subscribe to it so we get live balance updates
        try {
          const maybeState = walletAPI.state && walletAPI.state();
          if (maybeState && typeof maybeState.subscribe === 'function') {
            // subscribe and update balance when balances appear
            const sub = maybeState.subscribe((st: any) => {
              try {
                // several possible shapes: st.balance.utxo.total.coins, st.balance.utxo.available.coins, st.balances
                if (!st) return;
                // try explicit path
                const total = st?.balance?.utxo?.total?.coins ?? st?.balance?.utxo?.available?.coins ?? st?.balance?.coins;
                if (total !== undefined && total !== null) {
                  try {
                    const big = BigInt(total);
                    const ada = Number(big) / 1e6;
                    setBalance(`${ada.toFixed(6)} ADA`);
                    setBalanceDebug('state observable provided lovelace total');
                    return;
                  } catch (e) {
                    // ignore parse errors
                  }
                }

                // try balances map/array shapes
                const balances = st.balances ?? st?.balance?.balances;
                if (balances) {
                  const entries: Array<[string, any]> = [];
                  if (typeof balances.entries === 'function') {
                    for (const [k, v] of balances.entries()) entries.push([k, v]);
                  } else if (Array.isArray(balances)) {
                    for (const it of balances) {
                      if (Array.isArray(it) && it.length >= 2) entries.push([String(it[0]), it[1]]);
                      else if (it && typeof it === 'object' && it.unit) entries.push([it.unit, it.quantity ?? it.amount ?? 0]);
                    }
                  } else if (typeof balances === 'object') {
                    for (const k of Object.keys(balances)) entries.push([k, (balances as any)[k]]);
                  }
                  let selected: { key: string; qty: bigint } | null = null;
                  for (const [k, v] of entries) {
                    let qty: bigint = 0n;
                    if (typeof v === 'bigint') qty = v;
                    else if (typeof v === 'number') qty = BigInt(Math.floor(v));
                    else if (typeof v === 'string' && /^\d+$/.test(v)) qty = BigInt(v);
                    else if (v && typeof v === 'object') {
                      if (v.quantity !== undefined && typeof v.quantity === 'string' && /^\d+$/.test(v.quantity)) qty = BigInt(v.quantity);
                      else if (v.amount !== undefined && typeof v.amount === 'string' && /^\d+$/.test(v.amount)) qty = BigInt(v.amount);
                    }
                    const nativeLike = k === '' || k === 'lovelace' || k.toLowerCase().includes('lovelace') || k.toLowerCase().includes('native') || k.startsWith('mn_') || k.startsWith('mn_shield');
                    if (nativeLike && qty > 0n) { selected = { key: k, qty }; break; }
                    if (!selected || qty > selected.qty) selected = { key: k, qty };
                  }
                  if (selected && selected.qty !== undefined) {
                    const ada = Number(selected.qty) / 1e6;
                    setBalance(`${ada.toFixed(6)} ADA`);
                    setBalanceDebug('state observable provided balances');
                    return;
                  }
                }
              } catch (e) {
                // swallow subscriber errors
                console.debug('state subscription parse error', e);
              }
            });
            setStateSubscription(sub);
          }
        } catch (e) {
          console.debug('state subscription failed', e);
        }
      } else {
        throw new Error('Failed to enable wallet');
      }
    } catch (err: any) {
      console.error('Wallet connection failed:', err);
      setError(err.message || 'Failed to connect wallet');
    } finally {
      setLoading(false);
    }
  };

  const disconnectWallet = () => {
    // clean up any subscription created from wallet.state()
    try {
      if (stateSubscription && typeof stateSubscription.unsubscribe === 'function') {
        stateSubscription.unsubscribe();
      }
    } catch (e) {
      console.debug('failed to unsubscribe state subscription', e);
    }
    setStateSubscription(null);
    setWallet(null);
    setAddress('');
    setVotingService(null);
  };

  // Diagnostics removed in production - detection now handles Midnight `mnLace` injection

  console.log('📱 Rendering App, wallet:', !!wallet, 'service:', !!votingService);

  return (
    <div className="app">
      <header className="header">
        <h1>🗳️ OpenVote</h1>
        <p>Private Voting on Midnight Network with Zero-Knowledge Proofs</p>
      </header>

      <div className="wallet-section">
        {isSyncing && (
          <div style={{ color: 'gold', marginBottom: '0.5rem' }}>⏳ Syncing wallet…</div>
        )}
        {!wallet ? (
          <button 
            className="btn btn-primary" 
            onClick={connectWallet}
            disabled={loading}
          >
            {loading ? 'Connecting...' : '🔐 Connect Lace Wallet'}
          </button>
        ) : (
          <>
            <div className="connected-wallet" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span>✅ Connected:</span>
              <div style={{ fontFamily: 'monospace' }}>{address.slice(0, 8)}...{address.slice(-6)}</div>
              <button className="btn btn-sm" onClick={copyAddress} title="Copy address">📋</button>
              {copySuccess && <span style={{ fontSize: '0.9rem', opacity: 0.9 }}>{copySuccess}</span>}
              <button 
                className="btn btn-danger" 
                onClick={disconnectWallet}
                style={{ marginLeft: '1rem' }}
              >
                Disconnect
              </button>
            </div>
          </>
        )}
        {/* diagnostics removed */}
      </div>

      {error && (
        <div className="container">
          <div className="error">{error}</div>
        </div>
      )}

      {wallet && votingService && (
        <div className="container">
          <CreateProposal votingService={votingService} />
          <ProposalList votingService={votingService} userAddress={address} />
        </div>
      )}

      {!wallet && (
        <div className="container" style={{ textAlign: 'center', color: 'white', marginTop: '3rem' }}>
          <h2>Welcome to OpenVote</h2>
          <p style={{ marginTop: '1rem', fontSize: '1.1rem', opacity: 0.9 }}>
            Connect your Lace wallet to create proposals and vote privately.
          </p>
          <div style={{ marginTop: '2rem', background: 'rgba(255, 255, 255, 0.1)', padding: '2rem', borderRadius: '12px', backdropFilter: 'blur(10px)' }}>
            <h3 style={{ marginBottom: '1rem' }}>✨ Features</h3>
            <ul style={{ textAlign: 'left', maxWidth: '500px', margin: '0 auto', lineHeight: '2' }}>
              <li>🔐 Zero-knowledge proofs ensure vote privacy</li>
              <li>🗳️ One wallet, one vote per proposal</li>
              <li>⏰ Time-limited voting periods</li>
              <li>📊 Public tallies, private votes</li>
              <li>🚀 Deployed on Midnight Network testnet</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
