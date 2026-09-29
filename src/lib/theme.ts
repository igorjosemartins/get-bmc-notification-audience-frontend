import { useCallback, useState } from "react";

export type Theme = "light" | "dark";

// O tema inicial é aplicado por um script inline no index.html (evita piscar ao carregar).
export const THEME_STORAGE_KEY = "bmc-audience:theme";

const currentTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(currentTheme);

  const setTheme = useCallback((next: Theme) => {
    const root = document.documentElement;
    // Liga a transição de cores só durante a troca, para não animar o carregamento da página.
    root.classList.add("theme-transition");
    root.dataset.theme = next;
    window.setTimeout(() => root.classList.remove("theme-transition"), 350);
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Preferência só nesta sessão.
    }
  }, []);

  const toggle = useCallback(() => setTheme(currentTheme() === "dark" ? "light" : "dark"), [setTheme]);

  return { theme, toggle };
}
