import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import "./index.css";
import { getLocale } from "@/paraglide/runtime.js";

document.documentElement.lang = getLocale();

const root = document.getElementById("root");
if (root === null) {
  throw new Error("The root element is missing");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
