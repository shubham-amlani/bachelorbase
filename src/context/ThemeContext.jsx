import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // Default to Dark mode for everyone
  const [mode, setMode] = useState(() => {
    try {
      const saved = localStorage.getItem("bb_theme_v2");
      if (saved === "Light" || saved === "Dark") return saved;
      return "Dark";
    } catch (e) {
      return "Dark";
    }
  });
  const isDarkMode = mode === "Dark";

  const toggleMode = () => {
    const newMode = mode === "Light" ? "Dark" : "Light";
    setMode(newMode);
    try {
      localStorage.setItem("bb_theme_v2", newMode);
      localStorage.setItem("selectedMode", newMode);
    } catch (e) {}

    if (newMode === "Dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  // Sync on mount and mode changes
  useEffect(() => {
    if (mode === "Dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [mode]);

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleMode, mode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
};
