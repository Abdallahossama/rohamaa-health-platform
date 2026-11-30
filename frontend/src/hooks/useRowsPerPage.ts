"use client";

import { useState, useEffect } from "react";

const STORAGE_KEY = "rohamaa_rows_per_page";
const DEFAULT_ROWS = 10;

/**
 * Custom hook to manage rows per page preference globally
 * Saves the preference to localStorage for persistence across sessions
 */
export function useRowsPerPage() {
  const [rowsPerPage, setRowsPerPageState] = useState<number>(DEFAULT_ROWS);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed > 0) {
          setRowsPerPageState(parsed);
        }
      }
    } catch (error) {
      console.warn("Failed to load rows per page preference:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save to localStorage whenever it changes
  const setRowsPerPage = (value: number) => {
    try {
      if (value > 0) {
        setRowsPerPageState(value);
        localStorage.setItem(STORAGE_KEY, value.toString());
      }
    } catch (error) {
      console.warn("Failed to save rows per page preference:", error);
    }
  };

  return {
    rowsPerPage,
    setRowsPerPage,
    isLoaded, // Use this to prevent flickering during load
  };
}

