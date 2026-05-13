import { createContext, useContext, useState } from "react";
import { getAIConfig, saveAIConfig } from "@/config/aiConfig";

const AIContext = createContext(null);

export function AIProvider({ children }) {
  const [config, setConfig] = useState(getAIConfig());

  const updateConfig = (newConfig) => {
    const merged = { ...config, ...newConfig };
    saveAIConfig(merged);
    setConfig(merged);
  };

  return <AIContext.Provider value={{ config, updateConfig }}>{children}</AIContext.Provider>;
}

export const useAI = () => useContext(AIContext);