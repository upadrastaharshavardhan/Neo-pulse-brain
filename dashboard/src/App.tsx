import { Routes, Route, NavLink } from "react-router-dom";
import Home from "./pages/Home";
import Timeline from "./pages/Timeline";
import Chat from "./pages/Chat";
import Device from "./pages/Device";
import Inject from "./pages/Inject";

const navStyle = ({ isActive }: { isActive: boolean }) => ({
  padding: "8px 14px",
  borderRadius: 8,
  background: isActive ? "var(--accent)" : "transparent",
  color: isActive ? "#fff" : "var(--muted)",
  fontWeight: 500,
  fontSize: 14,
});

export default function App() {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside
        style={{
          width: 220,
          background: "var(--surface)",
          borderRight: "1px solid var(--border)",
          padding: "24px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.5 }}>NEO</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>Personal Memory OS</div>
        </div>
        <NavLink to="/" style={navStyle} end>
          Home
        </NavLink>
        <NavLink to="/timeline" style={navStyle}>
          Timeline
        </NavLink>
        <NavLink to="/chat" style={navStyle}>
          Ask NEO
        </NavLink>
        <NavLink to="/inject" style={navStyle}>
          Inject Memory
        </NavLink>
        <NavLink to="/device" style={navStyle}>
          Device
        </NavLink>
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 11, color: "var(--muted)" }}>
          MVP · stealth/ox-alpha
        </div>
      </aside>

      <main style={{ flex: 1, padding: 32, overflow: "auto" }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/inject" element={<Inject />} />
          <Route path="/device" element={<Device />} />
        </Routes>
      </main>
    </div>
  );
}