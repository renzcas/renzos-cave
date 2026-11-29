import React from "react";
import ReactDOM from "react-dom/client";
import Cockpit from "./Cockpit";

const target = document.getElementById("app") ?? document.getElementById("root");
if (target) {
  ReactDOM.createRoot(target).render(
    <React.StrictMode>
      <Cockpit />
    </React.StrictMode>
  );
}
