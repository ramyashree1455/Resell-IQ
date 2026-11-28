import React, { useState, useEffect } from "react";
import Interview from "./pages/Interview";
import ConditionReportViewer from "./pages/ConditionReport";
import PriceLens from "./pages/PriceLens";
import EvaluationTable from "./pages/EvaluationTable";
// Ramya's marketplace pages
import { api, getToken, setToken } from "./marketplace/api";
import Auth from "./marketplace/pages/Auth";
import Browse from "./marketplace/pages/Browse";
import Sell from "./marketplace/pages/Sell";
import Cart from "./marketplace/pages/Cart";
import Orders from "./marketplace/pages/Orders";
import Messages from "./marketplace/pages/Messages";
import Admin from "./marketplace/pages/Admin";
import "./styles.css";
import "./marketplace/market.css";

// marketplace tabs and who can see them (AI tabs are visible to everyone)
const MARKET_TABS = [
  { id: "browse", label: "Browse", roles: ["guest", "buyer", "seller", "admin"] },
  { id: "sell", label: "Sell", roles: ["seller", "admin"] },
  { id: "cart", label: "Cart", roles: ["buyer", "seller", "admin"] },
  { id: "orders", label: "Orders", roles: ["buyer", "seller", "admin"] },
  { id: "messages", label: "Messages", roles: ["buyer", "seller", "admin"] },
  { id: "admin", label: "Admin", roles: ["admin"] },
];
const AI_TABS = [
  { id: "interview", label: "AI Inspection" },
  { id: "report", label: "Certificate" },
  { id: "lens", label: "Fair Price" },
  { id: "table", label: "Audit" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("browse");
  const [user, setUser] = useState(null);
  const [chatTarget, setChatTarget] = useState(null);
  const [inspectListing, setInspectListing] = useState(null);   // listing being inspected from Sell

  // stay logged in after a page refresh
  useEffect(() => {
    if (getToken()) api("/auth/me").then(setUser).catch(() => setToken(null));
  }, []);

  const role = user?.role || "guest";
  const marketTabs = MARKET_TABS.filter((t) => t.roles.includes(role));
  const logout = () => { setToken(null); setUser(null); setActiveTab("browse"); };
  const openChat = (listingId, otherUserId) => { setChatTarget({ listingId, otherUserId }); setActiveTab("messages"); };
  // marketplace tabs other than Browse need a logged-in user
  const needsLogin = !user && MARKET_TABS.some((t) => t.id === activeTab && t.id !== "browse");
  const [latestReport, setLatestReport] = useState(null);
  const [priceLensInitial, setPriceLensInitial] = useState(null);
  
  // Real evaluations: persisted in localStorage, starts empty until an inspection is actually completed
  const [evaluations, setEvaluations] = useState(() => {
    try {
      const saved = localStorage.getItem("reselliq_evaluations");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("reselliq_evaluations", JSON.stringify(evaluations));
    } catch (e) {
      console.warn("Failed to persist evaluations:", e);
    }
  }, [evaluations]);

  // Theme management: persisted in localStorage, defaults to light
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("reselliq_theme") || "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("reselliq_theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const handleReportGenerated = (reportData) => {
    setInspectListing(null);
    setLatestReport(reportData);
    // Add real evaluated device to history list
    if (reportData && reportData.title) {
      const newEntry = {
        id: `RSIQ-${Math.floor(1000 + Math.random() * 9000)}`,
        title: reportData.title,
        category: reportData.category || "electronics",
        askingPrice: Number(reportData.askingPrice) || 0,
        grade: reportData.grade || "B",
        score: reportData.score || 80,
        confidence: reportData.confidence || 0.90,
        defectsCount: (reportData.defects || []).length,
        status: reportData.grade === "REJECTED" ? "Rejected (Non-Device)" : reportData.needs_manual_review ? "Flagged for Review" : "Verified & Active",
        date: new Date().toISOString().split("T")[0],
        fullReport: reportData,
      };
      setEvaluations((prev) => [newEntry, ...prev]);
    }
    // Flow: automatically transition to Condition Certificate for this device
    setActiveTab("report");
  };

  return (
    <div className="app-container">
      {/* Inspirante-Style Professional Navbar */}
      <nav className="navbar">
        <div className="nav-brand">
          <span className="brand-title">ReSellIQ</span>
          <span className="brand-badge">Marketplace</span>
        </div>

        <div className="nav-tabs">
          {marketTabs.map((t) => (
            <button key={t.id} className={`nav-tab ${activeTab === t.id ? "active" : ""}`} onClick={() => setActiveTab(t.id)}>
              {t.label}
            </button>
          ))}
          <span className="nav-divider" />
          {AI_TABS.map((t) => (
            <button key={t.id} className={`nav-tab ${activeTab === t.id ? "active" : ""}`}
                    onClick={() => { if (t.id === "interview") setInspectListing(null); setActiveTab(t.id); }}>
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {user ? (
            <>
              <span className="mk-muted mk-nowrap" title={user.role}>Hi, {user.name.split(" ")[0]}</span>
              <button className="btn btn-secondary" onClick={logout}>Log out</button>
            </>
          ) : (
            <button className="btn btn-primary" onClick={() => setActiveTab("login")}>Log in</button>
          )}
          <button className="theme-toggle-btn" onClick={toggleTheme}>
            {theme === "light" ? "Dark" : "Light"}
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="main-content">
        {/* ---------- marketplace (Ramya) ---------- */}
        {(activeTab === "login" || needsLogin) && !user && (
          <Auth onLoggedIn={(u) => { setUser(u); setActiveTab(u.role === "seller" ? "sell" : "browse"); }} />
        )}
        {activeTab === "browse" && (
          <Browse user={user} onNeedLogin={() => setActiveTab("login")} onOpenChat={openChat} />
        )}
        {user && activeTab === "sell" && (
          <Sell onStartInspection={(l) => { setInspectListing(l); setActiveTab("interview"); }} />
        )}
        {user && activeTab === "cart" && <Cart user={user} onPaid={() => setActiveTab("orders")} />}
        {user && activeTab === "orders" && <Orders user={user} />}
        {user && activeTab === "messages" && <Messages user={user} target={chatTarget} />}
        {user && activeTab === "admin" && <Admin user={user} />}

        {/* ---------- AI verification (Shreshta) ---------- */}
        {activeTab === "interview" && (
          <Interview
            onReportGenerated={handleReportGenerated}
            onNavigateTab={(tab) => setActiveTab(tab)}
            listing={inspectListing}
          />
        )}
        {activeTab === "report" && (
          <ConditionReportViewer
            report={latestReport}
            onStartNew={() => setActiveTab("interview")}
            onCheckFairPrice={(payload) => {
              setPriceLensInitial({ ...payload, _ts: Date.now() });
              setActiveTab("lens");
            }}
          />
        )}
        {activeTab === "lens" && <PriceLens initialQuery={priceLensInitial} />}
        {activeTab === "table" && (
          <EvaluationTable
            evaluations={evaluations}
            onInspectItem={(item) => {
              setLatestReport(item.fullReport || {
                title: item.title,
                category: item.category,
                askingPrice: item.askingPrice,
                grade: item.grade,
                score: item.score,
                confidence: item.confidence,
                needs_manual_review: item.status.includes("Review"),
                defects: [],
              });
              setActiveTab("report");
            }}
            onStartNew={() => setActiveTab("interview")}
          />
        )}
      </main>
    </div>
  );
}
