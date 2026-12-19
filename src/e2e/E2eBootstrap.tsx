import React, { useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { useApp } from '../state/AppContext';
import { applyE2eUrl, getE2eMode, subscribeE2eMode, type E2eMode } from './launch';

/** Seeds a deterministic session from a simulator-only `extrashift://e2e?mode=` link. */
export const E2eBootstrap: React.FC = () => {
  const { hydrated, applyE2eSession, logout } = useApp();
  const applyRef = useRef(applyE2eSession);
  const logoutRef = useRef(logout);
  const appliedMode = useRef<E2eMode | null>(null);
  applyRef.current = applyE2eSession;
  logoutRef.current = logout;

  useEffect(() => {
    const open = (url: string | null | undefined) => {
      applyE2eUrl(url);
    };
    Linking.getInitialURL().then(open).catch(() => {});
    const sub = Linking.addEventListener('url', (event) => open(event.url));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const apply = () => {
      const mode = getE2eMode();
      if (!hydrated || !mode || appliedMode.current === mode) return;
      appliedMode.current = mode;
      if (mode === 'welcome') {
        logoutRef.current();
        return;
      }
      applyRef.current(mode);
    };
    apply();
    return subscribeE2eMode(apply);
  }, [hydrated]);

  return null;
};
