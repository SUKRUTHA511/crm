import React, { createContext, useContext, useState } from 'react';

const SearchContext = createContext(null);

export function SearchProvider({ children }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [globalResults, setGlobalResults] = useState([]);
  const [isGlobalSearching, setIsGlobalSearching] = useState(false);

  const value = {
    searchTerm,
    setSearchTerm,
    globalResults,
    setGlobalResults,
    isGlobalSearching,
    setIsGlobalSearching,
  };

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function useSearch() {
  const ctx = useContext(SearchContext);
  if (!ctx) {
    // Provide safe defaults so components can call useSearch without wrapping in provider during simple tests
    return {
      searchTerm: '',
      setSearchTerm: () => {},
      globalResults: [],
      setGlobalResults: () => {},
      isGlobalSearching: false,
      setIsGlobalSearching: () => {},
    };
  }
  return ctx;
}

export default SearchContext;
