import { requireOptionalNativeModule } from 'expo';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

type Access = 'included' | 'legacy' | 'purchased' | 'free';
type PurchaseResult = Access | 'pending' | 'cancelled';

const store = Platform.OS === 'ios' ? requireOptionalNativeModule<{
  access: () => Promise<Access>;
  price: () => Promise<string>;
  purchase: () => Promise<PurchaseResult>;
  restore: () => Promise<Access>;
  addListener: (event: 'purchaseChanged', listener: () => void) => { remove: () => void };
}>('FullAccess') : null;

export function useFullAccess() {
  const [access, setAccess] = useState<Access | undefined>(store ? undefined : 'included');
  const [price, setPrice] = useState<string>();
  const [status, setStatus] = useState<'unavailable' | 'pending' | 'none'>();
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const activeOperation = useRef(false);
  const readVersion = useRef(0);

  const refresh = useCallback(async () => {
    if (!store || activeOperation.current) return;
    const version = ++readVersion.current;
    try {
      const next = await store.access();
      if (version === readVersion.current && !activeOperation.current) {
        setAccess(next);
        if (next !== 'free') setStatus(undefined);
      }
      return next;
    } catch {
      if (version === readVersion.current && !activeOperation.current) setStatus('unavailable');
    }
  }, []);

  useEffect(() => {
    if (!store) return;
    const purchases = store.addListener('purchaseChanged', () => void refresh());
    const foreground = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    void refresh();
    return () => {
      purchases.remove();
      foreground.remove();
      readVersion.current++;
    };
  }, [refresh]);

  useEffect(() => {
    if (!store || !visible || access !== 'free') return;
    let active = true;
    setPrice(undefined);
    store.price().then(value => { if (active) setPrice(value); })
      .catch(() => { if (active) setStatus('unavailable'); });
    return () => { active = false; };
  }, [visible, access]);

  async function transact(action: 'purchase' | 'restore' | 'retry') {
    if (!store || activeOperation.current || (action === 'purchase' && (access !== 'free' || !price))) return;
    activeOperation.current = true;
    readVersion.current++;
    setBusy(true);
    setStatus(undefined);
    try {
      if (action === 'retry') {
        const result = await store.access();
        setAccess(result);
        if (result === 'free') setPrice(await store.price());
      } else {
        const result = await store[action]();
        if (result === 'pending') setStatus('pending');
        else if (result !== 'cancelled') {
          setAccess(result);
          if (action === 'restore' && result === 'free') setStatus('none');
        }
      }
    } catch {
      setStatus('unavailable');
    } finally {
      activeOperation.current = false;
      setBusy(false);
      if (action !== 'retry') void refresh();
    }
  }

  return {
    enabled: !!store && access !== 'included',
    full: access !== undefined && access !== 'free',
    free: access === 'free',
    price, status, busy, visible, setVisible, transact,
  };
}
