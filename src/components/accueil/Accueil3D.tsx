'use dom';

import { useEffect, useRef } from 'react';
import type { DOMProps } from 'expo/dom';
import './accueil.css';
import { demarre, type OptionsAccueil } from './scenes';

/** La scène 3D (WebGL) dans une vue web : c'est ce qui la fait tourner dans Expo Go, sans module natif à installer. */
export default function Accueil3D({ dom: _dom, ...options }: OptionsAccueil & { dom?: DOMProps }) {
  const hote = useRef<HTMLDivElement>(null);
  const premieres = useRef(options);
  useEffect(() => {
    if (hote.current) void demarre(hote.current, premieres.current);
  }, []);
  return <div ref={hote} style={{ position: 'fixed', inset: 0 }} />;
}
