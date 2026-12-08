import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { installShortcuts } from "./commands";
import { flush, init, useStore } from "./store";
import "./styles/tokens.css";
import "./styles/app.css";
import "./styles/prose.css";

const applyTheme = () => {
  const { theme, fontSize } = useStore.getState();
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.setProperty("--editor-font", `${fontSize}px`);
};
applyTheme();
useStore.subscribe(applyTheme);

installShortcuts();
window.addEventListener("blur", () => void flush());
window.addEventListener("beforeunload", () => void flush());
document.addEventListener("contextmenu", (e) => {
  const editable = (e.target as HTMLElement).closest?.("input, textarea, [contenteditable=true]");
  if (!editable && !window.getSelection()?.toString()) e.preventDefault();
});
init();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
