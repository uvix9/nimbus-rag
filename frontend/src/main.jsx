import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Cloud, CloudDownload, Search, FileText, LayoutDashboard, Settings,
  CircleHelp, Sparkles, ArrowUpRight, LoaderCircle, CheckCircle2,
  AlertCircle, Clock3, Database, ChevronRight, X, Menu
} from "lucide-react";
import "./styles.css";

function App() {
  const [question, setQuestion] = useState("");
  const [topK, setTopK] = useState(3);
  const [results, setResults] = useState([]);
  const [syncInfo, setSyncInfo] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [apiOnline, setApiOnline] = useState(false);
  const [activeNav, setActiveNav] = useState("Workspace");
  const [mobileNav, setMobileNav] = useState(false);
  const [lastQuestion, setLastQuestion] = useState("");

  useEffect(() => {
    fetch("/api/health")
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(() => setApiOnline(true))
      .catch(() => setApiOnline(false));
  }, []);

  const hasIndexed = (syncInfo?.indexed_count ?? 0) > 0;
  const totalResults = results.length;

  async function syncDrive() {
    setSyncing(true);
    setError("");
    try {
      const response = await fetch("/api/sync-drive", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not sync Google Drive.");
      setSyncInfo(data);
      setResults([]);
      setLastQuestion("");
    } catch (e) {
      setError(e.message || "Something went wrong while syncing.");
    } finally {
      setSyncing(false);
    }
  }

  async function runSearch(e) {
    e?.preventDefault();
    if (question.trim().length < 3) {
      setError("Enter at least 3 characters to search your documents.");
      return;
    }
    setSearching(true);
    setError("");
    setLastQuestion(question.trim());
    try {
      const response = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim(), top_k: Number(topK) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Search failed.");
      setResults(data.results || []);
    } catch (e) {
      setError(e.message || "Unable to search documents.");
    } finally {
      setSearching(false);
    }
  }

  const groupedSources = useMemo(() => {
    if (!syncInfo?.indexed_files) return [];
    return syncInfo.indexed_files;
  }, [syncInfo]);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Cloud size={20} strokeWidth={2.4} /></div>
          <span>nimbus<span className="brand-dot">.</span></span>
          <button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={18}/></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          <button className={`nav-item ${activeNav === "Workspace" ? "active" : ""}`} onClick={() => {setActiveNav("Workspace");setMobileNav(false);}}>
            <LayoutDashboard size={18}/> <span>Overview</span>
          </button>
          <button className={`nav-item ${activeNav === "Documents" ? "active" : ""}`} onClick={() => {setActiveNav("Documents");setMobileNav(false);}}>
            <FileText size={18}/> <span>Documents</span>
            {syncInfo && <span className="nav-count">{syncInfo.indexed_count}</span>}
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={17}/></div>
            <div><strong>Need a hand?</strong><span>Explore your knowledge base</span></div>
            <ChevronRight size={16}/>
          </div>
          <button className="nav-item settings-item" onClick={() => setActiveNav("Settings")}><Settings size={18}/> <span>Settings</span></button>
          <div className="profile">
            <div className="avatar">N</div>
            <div className="profile-copy"><strong>Nimbus workspace</strong><span>Personal workspace</span></div>
            <span className={`status-dot ${apiOnline ? "online" : ""}`} title={apiOnline ? "API connected" : "API disconnected"} />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={20}/></button>
          <div className="breadcrumb">Workspace <ChevronRight size={14}/> <strong>{activeNav}</strong></div>
          <div className="topbar-right">
            <div className={`connection ${apiOnline ? "connected" : "disconnected"}`}><span/> {apiOnline ? "API connected" : "API offline"}</div>
            <div className="top-avatar">N</div>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><Sparkles size={14}/> YOUR KNOWLEDGE, CONNECTED</div>
              <h1>Good morning<span className="heading-period">.</span></h1>
              <p className="subtitle">Search across your documents and find the answers you need.</p>
            </div>
            <button className="sync-button" onClick={syncDrive} disabled={syncing || !apiOnline}>
              {syncing ? <LoaderCircle className="spin" size={17}/> : <CloudDownload size={17}/>}
              {syncing ? "Syncing Drive..." : "Sync Google Drive"}
            </button>
          </section>

          {!apiOnline && <div className="notice warning"><AlertCircle size={18}/><div><strong>Backend not connected</strong><span>Start your FastAPI server on port 8000, then refresh this page.</span></div></div>}

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-top"><span>Indexed documents</span><div className="stat-icon purple"><FileText size={17}/></div></div>
              <div className="stat-value">{syncInfo ? syncInfo.indexed_count : "—"}</div>
              <div className="stat-foot">{syncInfo ? "Available to search" : "Sync Drive to get started"}</div>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span>Skipped files</span><div className="stat-icon amber"><AlertCircle size={17}/></div></div>
              <div className="stat-value">{syncInfo ? syncInfo.skipped_count : "—"}</div>
              <div className="stat-foot">{syncInfo?.skipped_count ? "Could not be indexed" : "Files that need attention"}</div>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span>Search results</span><div className="stat-icon blue"><Search size={17}/></div></div>
              <div className="stat-value">{syncInfo ? totalResults : "—"}</div>
              <div className="stat-foot">{lastQuestion ? "For your latest query" : "Your latest search"}</div>
            </div>
          </section>

          <section className="search-panel">
            <div className="section-heading">
              <div><div className="section-kicker">ASK YOUR DOCUMENTS</div><h2>What would you like to know?</h2><p>Ask a question in plain language. Nimbus will look for relevant passages in your files.</p></div>
              <div className="sparkle-bubble"><Sparkles size={22}/></div>
            </div>
            <form className="search-form" onSubmit={runSearch}>
              <div className="search-input-wrap"><Search size={19}/><input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. What is our refund policy?" aria-label="Ask a question"/></div>
              <div className="search-actions">
                <label className="result-limit">Results <select value={topK} onChange={(e) => setTopK(e.target.value)}><option value={3}>3</option><option value={5}>5</option><option value={10}>10</option></select></label>
                <button className="ask-button" type="submit" disabled={searching || !apiOnline}>{searching ? <LoaderCircle className="spin" size={16}/> : null}{searching ? "Searching..." : "Ask Nimbus"} <ArrowUpRight size={16}/></button>
              </div>
            </form>
            <div className="suggestions"><span>TRY ASKING</span>{["How do I request a refund?","What is the leave policy?","Summarise IT security rules"].map((s) => <button key={s} onClick={() => setQuestion(s)}>{s}</button>)}</div>
          </section>

          {error && <div className="notice error"><AlertCircle size={18}/><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss"><X size={16}/></button></div>}

          <section className="results-section">
            <div className="results-heading"><div><div className="section-kicker">YOUR KNOWLEDGE BASE</div><h2>{lastQuestion ? "Search results" : "Recent activity"}</h2></div>{lastQuestion && <span className="result-count">{totalResults} {totalResults === 1 ? "match" : "matches"}</span>}</div>
            {lastQuestion ? (
              <div className="query-label"><Search size={15}/><span>{lastQuestion}</span></div>
            ) : null}
            {lastQuestion && results.length > 0 ? (
              <div className="result-list">{results.map((r, i) => <article className="result-card" key={`${r.source}-${i}`}>
                <div className="result-card-top"><div className="file-chip"><FileText size={15}/></div><div className="source-copy"><strong>{r.source}</strong><span>Relevant passage</span></div><div className="score">Match {r.score}</div></div>
                <p>{r.excerpt}</p>
              </article>)}</div>
            ) : lastQuestion ? (
              <div className="empty-state"><div className="empty-icon"><Search size={21}/></div><strong>No matching passages found</strong><span>Try asking in a different way or use broader keywords.</span></div>
            ) : (
              <div className="activity-card">
                {syncInfo ? <><div className="activity-icon success"><CheckCircle2 size={18}/></div><div className="activity-copy"><strong>Google Drive sync completed</strong><span>{syncInfo.indexed_count} documents indexed · {syncInfo.skipped_count} skipped</span></div><span className="activity-time"><Clock3 size={14}/> Just now</span></> :
                <><div className="activity-icon"><Database size={18}/></div><div className="activity-copy"><strong>Your workspace is ready</strong><span>Sync Google Drive to index your first documents.</span></div></>}
              </div>
            )}
          </section>

          {syncInfo?.skipped_files?.length > 0 && <section className="skipped-section"><h3>Files skipped during sync</h3>{syncInfo.skipped_files.map((f, i) => <div className="skipped-row" key={i}><FileText size={15}/><span>{f.file}</span><small>{f.reason}</small></div>)}</section>}
          {activeNav === "Documents" && groupedSources.length > 0 && <section className="skipped-section"><h3>Indexed documents</h3>{groupedSources.map((f) => <div className="skipped-row" key={f}><FileText size={15}/><span>{f}</span><small>Indexed</small></div>)}</section>}
          <footer>Made for clearer thinking. <span>·</span> Nimbus knowledge workspace</footer>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
