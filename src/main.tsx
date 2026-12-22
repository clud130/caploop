import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components";
import * as P from "./pages";
import * as S from "./staff";
import { StoreProvider, useStore } from "./store";
import "./styles.css";

function Guard({ children }: { children: React.ReactElement }) {
  const { signedIn } = useStore();
  return signedIn ? children : <Navigate to="/login" replace />;
}

function Only({ role, children }: { role: string; children: React.ReactElement }) {
  return useStore().role === role ? children : <Navigate to="/" replace />;
}

const adviser = (el: React.ReactElement) => <Only role="Adviser">{el}</Only>;
const panel = (el: React.ReactElement) => <Only role="Panelist">{el}</Only>;
const chair = (el: React.ReactElement) => <Only role="Chairperson">{el}</Only>;

const coordinator = (el: React.ReactElement) => <Only role="Coordinator">{el}</Only>;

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
        <Route path="/coordinator/schedule" element={coordinator(<P.Schedule />)} />
        <Route path="/roles" element={<P.Roles />} />
        <Route path="/adviser/review" element={adviser(<S.AdviserReview />)} />
        <Route path="/adviser/progress" element={adviser(<S.AdviseeProgress />)} />
        <Route path="/panel/packet" element={panel(<S.DefensePacket />)} />
        <Route path="/panel/comment" element={panel(<S.PanelComment />)} />
        <Route path="/panel/verify" element={panel(<S.VerifyRevision />)} />
        <Route path="/panel/score" element={panel(<S.ScoreDefense />)} />
        <Route path="/panel/score/:sample" element={panel(<S.ReviewScore />)} />
        <Route path="/panel/rating-sheet" element={panel(<S.RatingSheet />)} />
        <Route path="/chair/defense" element={chair(<S.ApproveDefense />)} />
        <Route path="/chair/printing" element={chair(<S.ApprovePrinting />)} />
        <Route path="/chair/results" element={chair(<S.PanelResults />)} />
        <Route path="/chair/clearance" element={chair(<S.ReviewClearance />)} />
        <Route path="/chair/approvals" element={chair(<S.Approvals />)} />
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
