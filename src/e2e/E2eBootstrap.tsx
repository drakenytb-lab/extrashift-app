import React, { useEffect, useRef } from 'react';
import { useApp } from '../state/AppContext';
import { getE2eMode } from './launch';

/** Seeds a deterministic session only when the simulator is launched with --EXTRASHIFT_E2E. */
export const E2eBootstrap: React.FC = () => {
  const { hydrated, applyE2eSession } = useApp();
  const applied = useRef(false);

  useEffect(() => {
    const mode = getE2eMode();
    if (!hydrated || !mode || mode === 'welcome' || applied.current) return;
    applied.current = true;
    applyE2eSession(mode);
  }, [hydrated, applyE2eSession]);

  return null;
};
