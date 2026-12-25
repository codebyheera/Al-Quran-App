/**
 * context/QariContext.jsx — Global Qari (reciter) selection
 * Provides reciter state persisted in localStorage
 */

import React, { createContext, useContext, useEffect, useState } from 'react';

const QariContext = createContext();

export const useQari = () => useContext(QariContext);

// Photos: data/reciterPhotos.js
export const RECITERS = [
  {
    id: 'abdulsamad',
    name: 'Abdul Samad',
    nameAr: 'عبد الصمد'
  },
  {
    id: 'sudais',
    name: 'Abdul Rahman Al-Sudais'
  },
  {
    id: 'ghamidi',
    name: 'Saad Al-Ghamdi'
  },
  {
    id: 'yasser',
    name: 'Yasser Al-Dosari',
    nameAr: 'ياسر الدوسري'
  },
  {
    id: 'alafasy',
    name: 'Mishary Al-Afasy',
    nameAr: 'مشاري العفاسي'
  },
];

export const QariProvider = ({ children }) => {
  const [reciter, setReciter] = useState(() => {
    return localStorage.getItem('selectedReciter') || 'alafasy';
  });

  // Reciter changed in another tab, or pulled from the cloud (lib/cloudSync.js).
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'selectedReciter') setReciter(e.newValue || 'alafasy');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const changeReciter = (id) => {
    setReciter(id);
    localStorage.setItem('selectedReciter', id);
  };

  const selectedReciter = RECITERS.find(r => r.id === reciter) || RECITERS[0];

  return (
    <QariContext.Provider value={{ reciter, changeReciter, reciters: RECITERS, selectedReciter }}>
      {children}
    </QariContext.Provider>
  );
};
