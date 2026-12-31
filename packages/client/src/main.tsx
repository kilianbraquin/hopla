import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import "./index.css";
import { createGettingStartedTasks } from "@/lib/api";
import { manageDialogFocus } from "@/lib/dialog-focus";
import { getLocale } from "@/paraglide/runtime.js";

document.documentElement.lang = getLocale();

const root = document.getElementById("root");
if (root === null) {
  throw new Error("The root element is missing");
}

manageDialogFocus();

// The backend cannot tell the language of the user. Waiting for it keeps a new user from seeing an
// empty list first, and a failure must not keep the application from rendering.
await createGettingStartedTasks(getLocale()).catch((error: unknown) => {
  console.error("Creating the getting started tasks failed", error);
});

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
