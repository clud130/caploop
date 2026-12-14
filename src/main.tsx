import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components";
import * as P from "./pages";
import { StoreProvider, useStore } from "./store";
import "./styles.css";

function Guard({ children }: { children: React.ReactElement }) {
  const { signedIn } = useStore();
  return signedIn ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<P.Login />} />
      <Route element={<Guard><Shell /></Guard>}>
        <Route path="/" element={<P.Home />} />
        <Route path="/lifecycle" element={<P.Lifecycle />} />
        <Route path="/documents" element={<P.Documents />} />
        <Route path="/submissions" element={<P.Submissions />} />
        <Route path="/versions" element={<P.Versions />} />
        <Route path="/versions/:id" element={<P.VersionPreview />} />
        <Route path="/compare" element={<P.Compare />} />
        <Route path="/upload" element={<P.Upload />} />
        <Route path="/feedback" element={<P.Feedback />} />
        <Route path="/feedback/:id" element={<P.Thread />} />
        <Route path="/analytics" element={<P.Analytics />} />
        <Route path="/rubrics" element={<P.Rubrics />} />
        <Route path="/clearance" element={<P.Clearance />} />
        <Route path="/amendment" element={<P.Amendment />} />
        <Route path="/notifications" element={<P.Notifications />} />
        <Route path="/profile" element={<P.Profile />} />
        <Route path="/settings" element={<P.Settings />} />
        <Route path="/roles" element={<P.Roles />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <StoreProvider>
        <App />
      </StoreProvider>
    </HashRouter>
  </React.StrictMode>
);
