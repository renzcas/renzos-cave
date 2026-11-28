import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Cockpit from "./Cockpit";
import "./Cockpit.css";

const container =
  document.getElementById("app") ?? document.getElementById("root");

if (container) {
  createRoot(container).render(
    <StrictMode>
      <Cockpit />
    </StrictMode>
  );
}
