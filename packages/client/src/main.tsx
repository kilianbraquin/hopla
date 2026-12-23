import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import "./index.css";
import { createGettingStartedTasks } from "@/lib/api";
import { getLocale } from "@/paraglide/runtime.js";

document.documentElement.lang = getLocale();

const root = document.getElementById("root");
if (root === null) {
  throw new Error("The root element is missing");
}

// The backend cannot tell the language of the user. Waiting for it keeps a new user from seeing an
// empty list first, and a failure leaves the application to show its own errors.
await createGettingStartedTasks(getLocale()).catch((error: unknown) => {
  console.error("Creating the getting started tasks failed", error);
});

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
