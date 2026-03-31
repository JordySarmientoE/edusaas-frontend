/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useEffect,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren
} from 'react';
import { getThemeForUser } from '../api/school-config.api';
import { useAuth } from '../hooks/useAuth';
import type { SchoolThemeConfig } from '../types/theme';

interface ThemeContextValue {
  theme: SchoolThemeConfig;
  setTheme: (theme: SchoolThemeConfig) => void;
}

const defaultTheme: SchoolThemeConfig = {
  schoolName: 'EduSaaS',
  primaryColor: '28 126 214',
  secondaryColor: '14 165 233',
  logoUrl: null,
  principalName: null
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const [theme, setThemeState] = useState<SchoolThemeConfig>(defaultTheme);

  useEffect(() => {
    document.documentElement.style.setProperty('--color-primary', theme.primaryColor);
    document.documentElement.style.setProperty('--color-secondary', theme.secondaryColor);
  }, [theme]);

  useEffect(() => {
    let isMounted = true;

    async function loadTheme() {
      if (!user) {
        setThemeState(defaultTheme);
        return;
      }

      const cacheKey = user.schoolId ? `edusaas.theme.${user.schoolId}` : null;
      const cached = cacheKey ? localStorage.getItem(cacheKey) : null;

      if (cached) {
        try {
          const parsed = JSON.parse(cached) as SchoolThemeConfig;
          if (isMounted) {
            setThemeState(parsed);
          }
        } catch {
          // Ignore corrupted cache and continue with API fetch.
        }
      }

      try {
        if (user.role !== 'school_admin' && user.role !== 'super_admin') {
          if (isMounted && cached) {
            return;
          }

          if (isMounted) {
            setThemeState({
              ...defaultTheme,
              schoolName: user.schoolName ?? defaultTheme.schoolName
            });
          }
          return;
        }

        const nextTheme = await getThemeForUser(user);
        if (!isMounted) {
          return;
        }

        setThemeState(nextTheme);
        if (cacheKey) {
          localStorage.setItem(cacheKey, JSON.stringify(nextTheme));
        }
      } catch {
        if (isMounted && !cached) {
          setThemeState({
            ...defaultTheme,
            schoolName: user.schoolName ?? defaultTheme.schoolName
          });
        }
      }
    }

    void loadTheme();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const value = useMemo(
    () => ({
      theme,
      setTheme(nextTheme: SchoolThemeConfig) {
        setThemeState(nextTheme);
      }
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeContext debe usarse dentro de ThemeProvider');
  }
  return context;
}
