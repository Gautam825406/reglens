import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, apiBlob, setToken as saveToken, token as savedToken } from "./api";

// ---------- shared bits ----------
function useTheme() {
  const [theme, setTheme] = useState(localStorage.getItem("reglens_theme") || "light");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("reglens_theme", theme);
  }, [theme]);
  return { theme, toggle: () => setTheme(theme === "light" ? "dark" : "light") };
}

function Modal({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ textAlign: "right", marginBottom: 4 }}><button className="btn small" onClick={onClose}><Icon name="x" size={14} /> Close</button></div>
        {children}
      </div>
    </div>
  );
}

function Err({ msg }: { msg: string }) {
  return msg ? <p style={{ color: "var(--red)" }}>{msg}</p> : null;
}

// Minimal stroke icon set (lucide-style paths), so no icon dependency is needed.
const ICONS: Record<string, React.ReactNode> = {
  home: <><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>,
  file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></>,
  upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></>,
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  columns: <><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="12" y1="3" x2="12" y2="21" /></>,
  alert: <><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></>,
  checks: <><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>,
  graph: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
  archive: <><polyline points="21 8 21 21 3 21 3 8" /><rect x="1" y="3" width="22" height="5" /><line x1="10" y1="12" x2="14" y2="12" /></>,
  chart: <><line x1="12" y1="20" x2="12" y2="10" /><line x1="18" y1="20" x2="18" y2="4" /><line x1="6" y1="20" x2="6" y2="16" /></>,
  sliders: <><line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /><line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" /></>,
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  search: <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
  layers: <><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></>,
  folder: <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />,
  calendar: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>,
  dollar: <><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>,
  moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
  arrow: <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>,
  check: <polyline points="20 6 9 17 4 12" />,
  plus: <><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>,
  menu: <><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></>,
  panel: <><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="9" y1="3" x2="9" y2="21" /></>,
  x: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
  info: <><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></>,
  building: <><rect x="4" y="2" width="16" height="20" rx="2" /><line x1="9" y1="22" x2="9" y2="18" /><line x1="15" y1="22" x2="15" y2="18" /><line x1="8" y1="6" x2="8.01" y2="6" /><line x1="16" y1="6" x2="16.01" y2="6" /><line x1="12" y1="6" x2="12.01" y2="6" /><line x1="8" y1="10" x2="8.01" y2="10" /><line x1="16" y1="10" x2="16.01" y2="10" /><line x1="12" y1="10" x2="12.01" y2="10" /></>,
};
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg className="ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
  );
}

// ---------- Landing ----------
const FEATURES: [string, string, string, string][] = [
  ["layers", "", "Clause-aware chunking", "Documents are split by clause and section — never by fixed token windows — so every citation points at a whole clause."],
  ["graph", "tone-violet", "Hybrid GraphRAG", "BM25 + vector search + graph traversal (AMENDS, SUPERSEDES, REFERENCES), merged and re-ranked, with a visible retrieval trace."],
  ["message", "tone-teal", "Citation-grounded answers", "Every claim maps to a clause with document, version, page and exact excerpt. Uncited claims are blocked, not shown."],
  ["search", "tone-green", "Honest abstention", "If the evidence is not in your documents, RegLens says so and shows what it searched — instead of inventing a clause."],
  ["alert", "tone-amber", "Conflict candidates", "Incompatible obligations across contracts are surfaced side by side for human confirmation — never as legal verdicts."],
  ["checks", "", "Obligation register", "Every obligation, date and penalty, searchable and filterable by party, type and due date, exportable to CSV."],
  ["folder", "tone-violet", "Knowledge graph", "Documents, clauses, parties, obligations and regulations linked — zoom, pan, explore, open the source clause."],
  ["archive", "tone-teal", "Evidence packs & audit", "Export any answer as a PDF with question, citations, versions and audit reference. Every question is logged."],
];
const FAQS = [
  ["Does RegLens give legal advice?", "No. RegLens retrieves and summarises evidence for a qualified reviewer. It does not advise, sign, file or approve compliance."],
  ["What happens when the answer is not in my documents?", "RegLens abstains and shows what it searched, so you can add the right document or narrow the question. Abstention is a scored, correct behaviour."],
  ["How is access control enforced?", "During retrieval: clauses from collections you cannot access are filtered out before ranking and generation, so they can never be cited or leaked."],
  ["What document types are supported?", "PDF, DOCX and TXT in v1. Scanned or low-quality PDFs are flagged with a parse-quality score, not silently trusted."],
  ["Is my data used to train models?", "No. Documents are stored in your database; generation (optional, Groq) receives only retrieved clauses you can access."],
];
const STEPS = [
  ["Upload", "PDF or DOCX contracts, policies and circulars."],
  ["Structure", "Clause chunking, extraction, knowledge-graph build, hybrid indexing."],
  ["Ask", "Hybrid retrieval with a trace, citation-grounded generation, faithfulness check."],
  ["Verify", "Click any citation to the exact clause; export an evidence pack for the file."],
];
const INDUSTRIES: [string, string, string][] = [
  ["Banking", "building", ""], ["Insurance", "shield", "tone-teal"], ["Fintech", "dollar", "tone-green"], ["Legal & Compliance", "file", "tone-violet"],
];

function Landing({ onStart, onLogin }: { onStart: () => void; onLogin: () => void }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  return (
    <div>
      <header className="landing-nav"><div className="landing-nav-in">
        <div className="logo">Reg<span>Lens</span></div>
        <nav className="nav-links">
          <a href="#features">Product</a><a href="#how">How it works</a><a href="#industries">Industries</a>
          <a href="#security">Security</a><a href="#faq">FAQ</a>
        </nav>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button className="btn btn-ghost" onClick={onLogin}>Login</button>
          <button className="btn btn-primary" onClick={onStart}>Get Started <Icon name="arrow" size={15} /></button>
        </div>
      </div></header>

      <div className="hero-wrap">
        <section className="hero">
          <div>
            <span className="eyebrow">Contract intelligence — citation-grounded</span>
            <h1 style={{ marginTop: 22 }}>Understand every clause.<br /><em>Trust every answer.</em></h1>
            <p className="lead">
              RegLens reads contracts, policies and regulatory circulars as a structured knowledge
              graph — and answers only with clause-level citations a lawyer or auditor can verify.
              If the evidence is not there, it says so.
            </p>
            <div className="hero-cta">
              <button className="btn btn-primary btn-lg" onClick={onStart}>Start Free <Icon name="arrow" size={16} /></button>
              <button className="btn btn-lg" onClick={onStart}>Explore Platform</button>
            </div>
            <div className="hero-note">
              <span><Icon name="check" size={15} /> Clause-level citations</span>
              <span><Icon name="check" size={15} /> Honest abstention</span>
              <span><Icon name="check" size={15} /> Evidence, not legal advice</span>
            </div>
          </div>
          <div className="hero-right">
            <div className="glow" />
            <div className="preview">
              <div className="preview-bar"><i /><i /><i /><span>RegLens · AI Ask</span></div>
              <div className="preview-body">
                <div className="preview-q"><Icon name="message" size={16} />“What is the current termination penalty if Acme Corp ends the Master Services Agreement?”</div>
                <p className="preview-a">The current penalty is <strong>₹2,50,000</strong> — Amendment No. 1 superseded the original ₹5,00,000 clause. <span className="badge badge-ok" style={{ marginLeft: 4 }}>ANSWERED</span></p>
                <div className="citation" onClick={onStart}>
                  <strong>[C1] Amendment No. 1, Clause 2 — New Termination Clause (p. 1)</strong>
                  <blockquote>“…Acme Corp shall pay Nimbus Technologies a termination penalty of ₹2,50,000. The termination penalty of ₹2,50,000 replaces the earlier penalty of ₹5,00,000…”</blockquote>
                </div>
                <p className="small muted" style={{ margin: "10px 0 0" }}>Every claim opens the exact clause in its document. Click any citation to verify it.</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="stats-strip"><div className="stats-strip-in">
        <div><b>0.897</b><span>Recall@5 on the golden set</span></div>
        <div><b>0.974</b><span>Faithfulness score</span></div>
        <div><b>9 / 9</b><span>Correct abstentions</span></div>
        <div><b>48</b><span>Golden-set test cases</span></div>
      </div></div>

      <section className="section">
        <div className="section-head"><span className="kicker">The problem</span><h2>A confident wrong answer is worse than no answer.</h2></div>
        <div className="problem">
          <div className="card bad">
            <h3><span className="icon-chip sm tone-red"><Icon name="x" size={16} /></span>Typical RAG chatbot</h3>
            <p>Finding the right clause takes hours. Connecting it to its amendment, its dates and its counterparty takes longer. And a normal RAG chatbot answers in seconds — sometimes inventing the clause. An unsupported answer looks finished.</p>
          </div>
          <div className="card good">
            <h3><span className="icon-chip sm"><Icon name="check" size={16} /></span>The RegLens answer</h3>
            <p>Parse by clause, extract parties, dates, obligations and penalties into a graph, retrieve with hybrid search, and refuse to show a claim without a citation.</p>
          </div>
        </div>
      </section>

      <div className="band"><section className="section" id="features">
        <div className="section-head center"><span className="kicker">Core features</span><h2>Built for people who have to sign off.</h2>
          <p>Every part of the pipeline is designed so an answer can be traced back to the exact words that support it.</p></div>
        <div className="grid grid-4">
          {FEATURES.map(([ic, tone, t, d]) => (
            <div className="card card-hover feat" key={t}>
              <span className={`icon-chip ${tone}`}><Icon name={ic} size={20} /></span>
              <h3>{t}</h3><p className="muted">{d}</p>
            </div>
          ))}
        </div>
      </section></div>

      <section className="section" id="how">
        <div className="section-head center"><span className="kicker">How it works</span><h2>From PDF to verified answer in four steps.</h2></div>
        <div className="steps">
          {STEPS.map(([t, d], i) => (
            <div className="card step" key={t}><span className="step-num">{i + 1}</span><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </section>

      <div className="band"><section className="section" id="industries">
        <div className="section-head"><span className="kicker">Industries</span><h2>Where evidence matters most.</h2></div>
        <div className="grid grid-4">
          {INDUSTRIES.map(([i, ic, tone]) => (
            <div className="card card-hover industry" key={i}>
              <span className={`icon-chip ${tone}`}><Icon name={ic} size={20} /></span>
              <div><strong>{i}</strong><p className="muted small">Vendor contracts, policies and circulars — answered with evidence.</p></div>
            </div>
          ))}
        </div>
      </section></div>

      <section className="section" id="security">
        <div className="security">
          <div>
            <span className="kicker">Security &amp; trust</span>
            <h2>Access control inside retrieval, not just the UI.</h2>
            <p className="muted" style={{ fontSize: 15.5 }}>FastAPI + Pydantic backend, PostgreSQL (+pgvector path) / SQLite local dev, Redis + worker in Compose, BM25 + TF-vector + graph retrieval with re-ranking, faithfulness gate, RAGAS-style evaluation on a golden set with a four-way ablation. See the README for the real measured numbers.</p>
          </div>
          <div className="card" style={{ padding: 26 }}>
            <ul className="check-list">
              <li><Icon name="check" size={16} />JWT authentication with salted password hashing</li>
              <li><Icon name="check" size={16} />Role-based access (Admin / Reviewer / Viewer) plus collection-level permissions enforced inside retrieval</li>
              <li><Icon name="check" size={16} />PII redaction in traces and rate limiting</li>
              <li><Icon name="check" size={16} />Full audit trail of every question and action</li>
              <li><Icon name="check" size={16} />Secrets only in environment variables</li>
              <li><Icon name="check" size={16} />Document text is treated as data, never as instructions</li>
            </ul>
          </div>
        </div>
      </section>

      <div className="band"><section className="section" id="faq" style={{ maxWidth: 820 }}>
        <div className="section-head center"><span className="kicker">FAQ</span><h2>Questions, answered with evidence.</h2></div>
        {FAQS.map(([q, a], i) => (
          <div className={`faq-item${openFaq === i ? " open" : ""}`} key={q}>
            <button className="faq-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>{q}<Icon name="plus" size={18} /></button>
            {openFaq === i && <p className="faq-a">{a}</p>}
          </div>
        ))}
      </section></div>

      <div style={{ padding: "80px 24px 0" }}>
        <div className="cta-band">
          <h2>See every answer’s evidence.</h2>
          <p>Load the synthetic demo contracts and ask your first grounded question in under a minute.</p>
          <button className="btn btn-lg" onClick={onStart}>Get Started <Icon name="arrow" size={16} /></button>
        </div>
      </div>

      <footer><div style={{ maxWidth: 1160, margin: "0 auto", display: "flex", gap: 20, justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
        <div>
          <div className="logo" style={{ fontSize: 16 }}>Reg<span>Lens</span></div>
          <div className="small" style={{ marginTop: 6 }}>Grounded GraphRAG for Contracts &amp; Compliance.</div>
        </div>
        <span className="small">RegLens provides evidence, not legal advice. Demo data in the app is synthetic and labelled as such.</span>
      </div></footer>
    </div>
  );
}

// ---------- Auth ----------
const QUICK_ACCOUNTS = [
  { label: "Admin", email: "admin@reglens.demo", password: "Admin@1234", icon: "shield", tone: "" },
  { label: "Demo viewer", email: "demo@reglens.demo", password: "Demo@1234", icon: "file", tone: "tone-teal" },
];
function Auth({ onAuthed, goLanding }: { onAuthed: (u: any) => void; goLanding: () => void }) {
  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [busy, setBusy] = useState(false);

  // One-click sign-in: fill the form with a demo account, then log in with it.
  async function quickLogin(acct: { email: string; password: string }) {
    setMode("login"); setEmail(acct.email); setPassword(acct.password);
    setErr(""); setMsg(""); setBusy(true);
    try {
      const r = await api("/api/auth/login", { method: "POST", body: JSON.stringify(acct) });
      saveToken(r.token); onAuthed(r.user);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setMsg(""); setBusy(true);
    try {
      if (mode === "login") {
        const r = await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
        saveToken(r.token); onAuthed(r.user);
      } else if (mode === "register") {
        const r = await api("/api/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) });
        saveToken(r.token); onAuthed(r.user);
        setMsg("Account created. The first account on a fresh system becomes Admin.");
      } else if (mode === "forgot") {
        const r = await api("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
        if (r.dev_reset_token) { setResetToken(r.dev_reset_token); setMode("reset"); }
        setMsg("If the email exists, a reset token was issued (dev-only: shown below, since no email provider is configured in v1).");
      } else {
        await api("/api/auth/reset-password", { method: "POST", body: JSON.stringify({ token: resetToken, new_password: password }) });
        setMsg("Password reset. Please sign in."); setMode("login");
      }
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <div className="auth">
    <aside className="auth-aside">
      <div className="logo" style={{ fontSize: 20 }}>Reg<span>Lens</span></div>
      <div>
        <h2>Understand every clause. Trust every answer.</h2>
        <blockquote>
          “What is the current termination penalty for Acme Corp?”<br />
          <b>₹2,50,000</b> — citing <b>Amendment No. 1, Clause 2</b>, which superseded the original ₹5,00,000 clause.
        </blockquote>
      </div>
      <div className="small" style={{ color: "#8b93b8" }}>RegLens provides evidence, not legal advice.</div>
    </aside>
    <div className="auth-main"><div className="auth-card">
      <div className="logo" style={{ fontSize: 20, marginBottom: 28 }}>Reg<span>Lens</span></div>
      <h1>{mode === "login" ? "Welcome back" : mode === "register" ? "Create your account" : mode === "forgot" ? "Forgot password" : "Reset password"}</h1>
      <p className="muted" style={{ margin: 0 }}>{mode === "login" ? "Sign in to your RegLens workspace." : "The first account registered on a fresh system becomes Admin."}</p>
      <div className="quick-login">
        <div className="quick-login-label"><Icon name="info" size={14} />Quick sign-in — click an account to log in instantly</div>
        <div className="quick-login-grid">
          {QUICK_ACCOUNTS.map((a) => (
            <button key={a.email} type="button" className="quick-acct" disabled={busy} onClick={() => quickLogin(a)}>
              <span className={`icon-chip sm ${a.tone}`}><Icon name={a.icon} size={16} /></span>
              <span className="quick-acct-text">
                <span className="quick-acct-role">{a.label}</span>
                <span className="quick-acct-cred">{a.email}</span>
                <span className="quick-acct-cred">{a.password}</span>
              </span>
              <Icon name="arrow" size={16} />
            </button>
          ))}
        </div>
      </div>
      <div className="or-divider"><span>or sign in manually</span></div>
      <form onSubmit={submit} className="grid" style={{ marginTop: 20, gap: 12 }}>
        {mode === "register" && <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />}
        <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {mode === "forgot" ? null : <input placeholder={mode === "reset" ? "New password (min 8 chars)" : "Password (min 8 chars)"} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />}
        {mode === "reset" && <input placeholder="Reset token" value={resetToken} onChange={(e) => setResetToken(e.target.value)} required />}
        <button className="btn btn-primary" disabled={busy}>{busy ? "Working…" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : mode === "forgot" ? "Send reset token" : "Reset password"}</button>
      </form>
      <Err msg={err} />
      {msg && <p style={{ color: "var(--green)" }}>{msg}</p>}
      {resetToken && mode === "reset" && <p className="small"><strong>Dev-only reset token:</strong> <code>{resetToken}</code></p>}
      <div className="auth-links">
        {mode !== "login" && <a href="#" onClick={(e) => { e.preventDefault(); setMode("login"); }}>Sign in</a>}
        {mode !== "register" && <a href="#" onClick={(e) => { e.preventDefault(); setMode("register"); }}>Create account</a>}
        {mode !== "forgot" && mode !== "reset" && <a href="#" onClick={(e) => { e.preventDefault(); setMode("forgot"); }}>Forgot password?</a>}
        <a href="#" onClick={(e) => { e.preventDefault(); goLanding(); }} style={{ marginLeft: "auto", color: "var(--muted)" }}>← Back to site</a>
      </div>
    </div></div>
    </div>
  );
}

// ---------- App shell ----------
const NAV = [
  ["overview", "Overview"], ["library", "Document Library"], ["upload", "Upload Documents"],
  ["ask", "AI Ask"], ["compare", "Compare Documents"], ["conflicts", "Conflict Detection"],
  ["obligations", "Obligation Register"], ["graph", "Knowledge Graph"], ["history", "Answer History"],
  ["evidence", "Evidence Packs"], ["admin", "Evaluation & Admin"], ["settings", "Settings"],
] as const;
type View = (typeof NAV)[number][0];
const NAV_ICON: Record<View, string> = {
  overview: "home", library: "file", upload: "upload", ask: "message", compare: "columns", conflicts: "alert",
  obligations: "checks", graph: "graph", history: "clock", evidence: "archive", admin: "chart", settings: "sliders",
};
const NAV_GROUPS: [string, View[]][] = [
  ["Workspace", ["overview", "library", "upload"]],
  ["Analysis", ["ask", "compare", "conflicts", "graph"]],
  ["Records", ["obligations", "history", "evidence"]],
  ["System", ["admin", "settings"]],
];
const VIEW_SUB: Record<View, string> = {
  overview: "Your document intelligence at a glance.",
  library: "Every contract, policy and circular you can access.",
  upload: "Add documents — they are parsed by clause and indexed automatically.",
  ask: "Ask in plain language. Every answer is grounded in clause-level citations.",
  compare: "Line up two documents clause by clause.",
  conflicts: "Incompatible obligations surfaced for human review.",
  obligations: "Every obligation, date and penalty in one register.",
  graph: "How documents, clauses, parties and obligations connect.",
  history: "Every question asked, with its answer and citations.",
  evidence: "PDF evidence packs ready to file.",
  admin: "Evaluation, users, ingestion health and audit logs.",
  settings: "Profile, password and appearance.",
};

function useApi<T>(path: string | null, deps: any[] = []): { data: T | null; err: string; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    api(path).then((d) => live && setData(d)).catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, [path, tick, ...deps]);
  return { data, err, reload: () => setTick((t) => t + 1) };
}

function ClauseModal({ docId, clauseId, onClose }: { docId: string; clauseId?: string; onClose: () => void }) {
  const { data: clauseData } = useApi<any>(!docId && clauseId ? `/api/clauses/${clauseId}` : null);
  const resolvedDocId = docId || clauseData?.document_id || "";
  const { data } = useApi<any>(resolvedDocId ? `/api/documents/${resolvedDocId}` : null);
  if (!data) return <Modal onClose={onClose}><p>Loading document…</p></Modal>;
  const clauses = data.clauses || [];
  return (
    <Modal onClose={onClose}>
      <h2>{data.title} {data.is_demo && <span className="badge badge-demo">DEMO / SYNTHETIC</span>}</h2>
      <p className="muted small">Version {data.current_version} · Status: {data.status} · Parse quality: {Math.round((data.parse_quality || 1) * 100)}%</p>
      {clauses.map((c: any) => (
        <div key={c.id} id={`clause-${c.id}`} style={c.id === clauseId ? { background: "var(--blue-soft)", borderRadius: 8, padding: 10 } : { padding: 10 }}>
          <strong>Clause {c.clause_no} — {c.heading}</strong> <span className="muted small">(p. {c.page_ref})</span>
          {!c.is_current && <span className="badge badge-warn" style={{ marginLeft: 6 }}>SUPERSEDED</span>}
          <p style={{ margin: "6px 0 0" }}>{c.text}</p>
        </div>
      ))}
    </Modal>
  );
}

function Overview({ user }: { user: any }) {
  const { data, err, reload } = useApi<any>("/api/overview");
  const { data: recent } = useApi<any[]>("/api/history");
  const [seedMsg, setSeedMsg] = useState("");
  async function seed() {
    try { const r = await api("/api/admin/seed", { method: "POST" }); setSeedMsg(`Demo data loaded: ${r.created} new documents, ${r.documents} total, ${r.clauses} clauses.`); reload(); }
    catch (e: any) { setSeedMsg(e.message); }
  }
  if (!data) return <p className="loading">Loading overview…</p>;
  return (
    <div>
      <Err msg={err} />
      <div className="grid grid-4 stat-grid">
        {[["Total Documents", data.total_documents, "file", ""], ["Indexed Clauses", data.indexed_clauses, "layers", "tone-violet"],
          ["Active Collections", data.active_collections, "folder", "tone-teal"], ["Pending Ingestion", data.pending_ingestion, "clock", "tone-amber"],
          ["Detected Conflicts", data.detected_conflicts, "alert", "tone-red"], ["Upcoming Obligations", data.upcoming_obligations, "calendar", "tone-green"],
          ["Your Questions", data.recent_questions, "message", ""], ["AI cost (you, $)", data.total_cost_usd, "dollar", "tone-teal"]].map(([l, v, ic, tone]) => (
          <div className="card card-hover stat" key={l as string}>
            <span className={`icon-chip ${tone}`}><Icon name={ic as string} size={20} /></span>
            <div><div className="muted small">{l}</div><div className="stat-num">{v}</div></div>
          </div>
        ))}
      </div>
      <p className="small muted" style={{ marginTop: 10 }}>{data.demo_data_note}</p>
      {data.failed_ingestion > 0 && <p><span className="badge badge-bad">{data.failed_ingestion} failed ingestion(s)</span> — see Evaluation &amp; Admin → Ingestion health.</p>}
      {user.role === "admin" && (
        <div className="card" style={{ marginTop: 16 }}>
          <strong>Demo data</strong>
          <p className="muted small">Load 5 synthetic vendor contracts + 1 RBI-style circular + 1 restricted board document (labelled DEMO / SYNTHETIC). The demo journey: ask about termination penalties, click citations, ask an unanswerable question, check conflicts.</p>
          <button className="btn btn-primary" onClick={seed}>Load demo data</button>
          {seedMsg && <p className="small">{seedMsg}</p>}
        </div>
      )}
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Recent AI queries</h3>
        {(recent || []).slice(0, 5).map((q: any) => (
          <p key={q.id} className="small" style={{ margin: "8px 0" }}>
            {q.question} — <span className="muted">{q.status}{q.status === "stale" ? " (source document updated)" : ""} · confidence {q.confidence} · {q.mode}</span>
          </p>
        ))}
        {(!recent || recent.length === 0) && <p className="muted small">No questions yet — open AI Ask.</p>}
      </div>
    </div>
  );
}

function Library() {
  const { data: docs, reload } = useApi<any[]>("/api/documents");
  const { data: cols } = useApi<any[]>("/api/collections");
  const [q, setQ] = useState("");
  const [coll, setColl] = useState("");
  const [status, setStatus] = useState("");
  const [openDoc, setOpenDoc] = useState<string | null>(null);
  const [reproc, setReproc] = useState("");
  const filtered = (docs || []).filter((d: any) =>
    (!q || d.title.toLowerCase().includes(q.toLowerCase())) &&
    (!coll || d.collection_id === coll) && (!status || d.status === status));
  async function reprocess(id: string) {
    try { await api(`/api/documents/${id}/reprocess`, { method: "POST" }); setReproc("Reprocessed — status updated."); reload(); }
    catch (e: any) { setReproc(e.message); }
  }
  return (
    <div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <input placeholder="Search documents…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} />
        <select value={coll} onChange={(e) => setColl(e.target.value)} style={{ maxWidth: 240 }}>
          <option value="">All collections</option>
          {(cols || []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 180 }}>
          <option value="">All statuses</option>
          {["ready", "processing", "failed", "uploaded"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {reproc && <p className="small">{reproc}</p>}
      <div className="card" style={{ padding: 0, overflow: "auto" }}>
        <table><thead><tr><th>Document</th><th>Collection</th><th>Type</th><th>Status</th><th>Clauses</th><th>Quality</th><th></th></tr></thead>
          <tbody>
            {filtered.map((d: any) => (
              <tr key={d.id}>
                <td>{d.title} {d.is_demo && <span className="badge badge-demo">DEMO</span>}</td>
                <td>{d.collection_name}</td><td>{d.doc_type}</td>
                <td>{d.status === "ready" ? <span className="badge badge-ok">Ready</span> : d.status === "failed" ? <span className="badge badge-bad">Failed</span> : <span className="badge badge-warn">{d.status}</span>}{d.error && <div className="small muted">{d.error}</div>}</td>
                <td>{d.clauses}</td><td>{Math.round((d.parse_quality || 1) * 100)}%</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <button className="btn" onClick={() => setOpenDoc(d.id)}>Open</button>{" "}
                  {d.status === "failed" && <button className="btn" onClick={() => reprocess(d.id)}>Retry</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="muted" style={{ padding: 16 }}>No documents match. Upload some, or load demo data from Overview (Admin).</p>}
      </div>
      {openDoc && <DocDetail docId={openDoc} onClose={() => setOpenDoc(null)} onReprocess={reprocess} />}
    </div>
  );
}

function DocDetail({ docId, onClose, onReprocess }: { docId: string; onClose: () => void; onReprocess: (id: string) => void }) {
  const { data } = useApi<any>(`/api/documents/${docId}`);
  const [tab, setTab] = useState("clauses");
  if (!data) return <Modal onClose={onClose}><p>Loading…</p></Modal>;
  return (
    <Modal onClose={onClose}>
      <h2>{data.title} {data.is_demo && <span className="badge badge-demo">DEMO / SYNTHETIC</span>}</h2>
      <dl className="kv">
        <dt>Collection</dt><dd>{data.collection_name}</dd>
        <dt>Status</dt><dd>{data.status} · parse quality {Math.round((data.parse_quality || 1) * 100)}% {data.parse_notes}</dd>
        <dt>Version</dt><dd>{data.current_version} ({data.versions?.length || 1} version(s) stored)</dd>
        <dt>Graph edges</dt><dd>{data.graph_edges}</dd>
      </dl>
      <div className="tabs" style={{ marginTop: 14 }}>
        {(["clauses", "obligations", "versions"] as const).map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
        <button onClick={() => onReprocess(docId)}>Reprocess</button>
      </div>
      {tab === "clauses" && (data.clauses || []).map((c: any) => (
        <div key={c.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
          <strong>Clause {c.clause_no} — {c.heading}</strong> <span className="muted small">(p. {c.page_ref})</span>
          {!c.is_current && <span className="badge badge-warn" style={{ marginLeft: 6 }}>SUPERSEDED</span>}
          <p style={{ margin: "4px 0 0" }}>{c.text}</p>
        </div>
      ))}
      {tab === "obligations" && ((data.obligations || []).length === 0 ? <p className="muted">No obligations extracted from this document.</p> :
        <table><thead><tr><th>Party</th><th>Obligation</th><th>Type</th><th>Penalty</th><th>Due</th></tr></thead>
          <tbody>{data.obligations.map((o: any) => (
            <tr key={o.id}><td>{o.party}</td><td>{o.obligation}</td><td>{o.type}</td><td>{o.penalty}</td><td>{o.due_date || "—"}</td></tr>
          ))}</tbody></table>)}
      {tab === "versions" && (data.versions || []).map((v: any) => (
        <p key={v.version_no} className="small">Version {v.version_no} — {v.chars} characters — {v.created_at}</p>
      ))}
    </Modal>
  );
}

function Upload() {
  const { data: cols, reload: reloadCols } = useApi<any[]>("/api/collections");
  const [coll, setColl] = useState("");
  const [drag, setDrag] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [newColl, setNewColl] = useState("");
  useEffect(() => { if (cols && cols.length && !coll) setColl(cols[0].id); }, [cols]);
  async function uploadFiles(files: FileList | File[]) {
    if (!coll) { setResults([{ error: "Pick a collection first." }]); return; }
    setBusy(true);
    const out: any[] = [];
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", f); fd.append("collection_id", coll);
      try {
        const res = await fetch(`${(await import("./api")).API_BASE}/api/documents`, {
          method: "POST", headers: { Authorization: `Bearer ${savedToken()}` }, body: fd,
        });
        const body = await res.json();
        if (res.status === 409) {
          out.push({ file: f.name, duplicate: body, error: body.detail });
        } else if (!res.ok) {
          out.push({ file: f.name, error: body.detail || `Failed (${res.status})` });
        } else {
          out.push({ file: f.name, ok: true, clauses: body.ingestion?.clauses, status: body.status });
        }
      } catch (e: any) { out.push({ file: f.name, error: e.message }); }
    }
    setResults(out); setBusy(false);
  }
  async function uploadAsVersion(file: File, docId: string) {
    const fd = new FormData();
    fd.append("file", file); fd.append("collection_id", coll); fd.append("as_version_of", docId);
    const res = await fetch(`${(await import("./api")).API_BASE}/api/documents`, {
      method: "POST", headers: { Authorization: `Bearer ${savedToken()}` }, body: fd,
    });
    const body = await res.json();
    setResults([{ file: file.name, ok: res.ok, status: body.status, version: body.current_version, error: body.detail }]);
  }
  async function createCollection() {
    if (!newColl.trim()) return;
    await api("/api/collections", { method: "POST", body: JSON.stringify({ name: newColl.trim() }) });
    setNewColl(""); reloadCols();
  }
  return (
    <div>
      <div className="card" style={{ marginBottom: 14 }}>
        <label className="small muted">Collection</label>
        <select value={coll} onChange={(e) => setColl(e.target.value)}>
          {(cols || []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input placeholder="New collection name" value={newColl} onChange={(e) => setNewColl(e.target.value)} />
          <button className="btn" onClick={createCollection}>Create collection</button>
        </div>
      </div>
      <div className={`dropzone${drag ? " drag" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); uploadFiles(e.dataTransfer.files); }}>
        <span className="icon-chip"><Icon name="upload" size={24} /></span>
        <p style={{ margin: "8px 0 2px", color: "var(--ink)", fontSize: 15 }}><strong>Drag &amp; drop PDF, DOCX or TXT files here</strong></p>
        <p className="small">Multiple files supported · max 25 MB each · SHA-256 duplicate detection with versioning</p>
        <input type="file" multiple accept=".pdf,.docx,.txt,.md" onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
      </div>
      {busy && <p className="loading">Uploading &amp; ingesting…</p>}
      {results.map((r, i) => (
        <div className="card" key={i} style={{ marginTop: 10 }}>
          <strong>{r.file}</strong>{" "}
          {r.ok ? <span className="badge badge-ok">Ready · {r.clauses ?? "?"} clauses{r.version ? ` · v${r.version}` : ""}</span>
            : <span className="badge badge-bad">Failed</span>}
          {r.error && <p className="small">{r.error}</p>}
          {r.duplicate && (
            <div style={{ marginTop: 8 }}>
              <p className="small">Matches existing document “{r.duplicate.duplicate_of.title}” (v{r.duplicate.duplicate_of.version}).</p>
              <button className="btn" onClick={async () => {
                const input = document.querySelector('input[type="file"]') as HTMLInputElement;
                const f = input?.files?.[0];
                if (f) await uploadAsVersion(f, r.duplicate.duplicate_of.id);
              }}>Upload as new version instead</button>
              <span className="small muted"> — re-select the same file first if needed; previous answers citing it will be flagged stale.</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const SUGGESTED = [
  "What is the current termination penalty if Acme Corp ends the Master Services Agreement for convenience?",
  "What are the termination penalties across all vendor contracts?",
  "What audit rights does the RBI circular require for IT service providers?",
  "What is the late payment penalty under the Supply Agreement?",
  "What is the arbitration venue for disputes under these contracts?",
];

function Ask() {
  const { data: cols } = useApi<any[]>("/api/collections");
  const [question, setQuestion] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [answer, setAnswer] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [clauseOpen, setClauseOpen] = useState<any | null>(null);
  const [showTrace, setShowTrace] = useState(false);

  async function ask(q?: string) {
    const text = (q ?? question).trim();
    if (text.length < 3) return;
    setBusy(true); setErr(""); setAnswer(null);
    try {
      const r = await api("/api/ask", { method: "POST", body: JSON.stringify({ question: text, collection_ids: selected.length ? selected : null }) });
      setAnswer(r);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <div>
      <div className="card">
        <label className="small muted">Collections to search (empty = all you can access)</label>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", margin: "8px 0" }}>
          {(cols || []).map((c: any) => (
            <label key={c.id} className="small" style={{ display: "flex", gap: 5, alignItems: "center" }}>
              <input type="checkbox" style={{ width: "auto" }} checked={selected.includes(c.id)}
                onChange={(e) => setSelected(e.target.checked ? [...selected, c.id] : selected.filter((x) => x !== c.id))} />
              {c.name}
            </label>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input placeholder="Ask a question about your contracts…" value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask()} />
          <button className="btn btn-primary" onClick={() => ask()} disabled={busy} style={{ minWidth: 110 }}><Icon name="search" size={15} />{busy ? "Searching…" : "Ask"}</button>
        </div>
        <p className="small muted" style={{ marginTop: 10 }}>Suggested:</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {SUGGESTED.map((s) => <button key={s} className="btn small" onClick={() => { setQuestion(s); ask(s); }}>{s.slice(0, 60)}…</button>)}
        </div>
      </div>
      <Err msg={err} />
      {busy && <p className="loading">Retrieving clauses (BM25 + vector + graph)…</p>}
      {answer && (
        <div className="card" style={{ marginTop: 14 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className={`badge ${answer.status === "abstained" ? "badge-warn" : answer.status === "answered" ? "badge-ok" : "badge-demo"}`}>{answer.status.toUpperCase()}</span>
            <span className="small muted">Mode: {answer.mode} · Confidence: {answer.confidence}
              {answer.model ? ` · ${answer.model}` : ""} · {answer.latency_ms} ms
              {answer.tokens ? ` · ${answer.tokens} tokens · $${answer.cost_usd}` : " · 0 tokens (extractive)"}</span>
          </div>
          {answer.status === "abstained" ? (
            <div>
              <p style={{ marginTop: 12 }}><strong>{answer.answer}</strong></p>
              <p className="muted small">What was searched: {answer.searched?.clauses_considered ?? 0} clauses considered
                across collections you can access. {answer.searched?.note || ""}</p>
              {(answer.searched?.retrieved || []).length > 0 && (
                <p className="small">Closest clauses found (none supported an answer):</p>
              )}
              {(answer.searched?.retrieved || []).map((r: any) => (
                <p key={r.clause_id} className="small muted">• {r.document_title}, Clause {r.clause_no}</p>
              ))}
            </div>
          ) : (
            <div>
              <p style={{ whiteSpace: "pre-wrap", marginTop: 12 }}>{answer.answer}</p>
              {answer.confidence_basis && (
                <p className="small muted">Confidence basis: {answer.confidence_basis.supporting_clauses} supporting clause(s) across {answer.confidence_basis.documents_cited} document(s); faithfulness {answer.confidence_basis.faithfulness}. {answer.confidence_basis.note}</p>
              )}
              <h3 style={{ marginTop: 16 }}>Citations — click to open the clause in context</h3>
              {answer.citations.map((c: any) => (
                <div key={c.clause_id} className="citation" onClick={() => setClauseOpen(c)}>
                  <strong>[C{c.citation_no}] {c.document_title} (v{c.version}), Clause {c.clause_no} — {c.heading} (p. {c.page_ref})</strong>
                  <span className="small muted" style={{ marginLeft: 8 }}>support {c.support} · score {c.score}</span>
                  <blockquote>{c.text}</blockquote>
                </div>
              ))}
              <button className="btn" onClick={() => setShowTrace(!showTrace)}>{showTrace ? "Hide" : "Show"} retrieval trace</button>
              {showTrace && answer.retrieval_trace && (
                <table style={{ marginTop: 10 }}><thead><tr><th>Clause</th><th>Score</th><th>BM25</th><th>Vector</th><th>Graph</th><th>Overlap</th></tr></thead>
                  <tbody>{answer.retrieval_trace.map((t: any) => {
                    const c = answer.citations.find((x: any) => x.clause_id === t.clause_id);
                    return <tr key={t.clause_id}><td>{c ? `${c.document_title} §${c.clause_no}` : t.clause_id.slice(0, 8)}</td><td>{t.score}</td><td>{t.trace.bm25}</td><td>{t.trace.vector}</td><td>{t.trace.graph}</td><td>{t.trace.overlap}</td></tr>;
                  })}</tbody></table>
              )}
              <div style={{ marginTop: 12 }}>
                <button className="btn" onClick={async () => {
                  const blob = await apiBlob("/api/evidence-pack", { method: "POST", body: JSON.stringify({ question_id: answer.question_id }) });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a"); a.href = url; a.download = `evidence-pack-${answer.question_id.slice(0, 8)}.pdf`; a.click();
                  URL.revokeObjectURL(url);
                }}>Download evidence pack (PDF)</button>
              </div>
            </div>
          )}
        </div>
      )}
      {clauseOpen && <ClauseModal docId={clauseOpen.document_id} clauseId={clauseOpen.clause_id} onClose={() => setClauseOpen(null)} />}
    </div>
  );
}

function Compare() {
  const { data: docs } = useApi<any[]>("/api/documents");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [result, setResult] = useState<any | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (docs && docs.length >= 2 && !a) { setA(docs[0].id); setB(docs[1].id); } }, [docs]);
  async function run() {
    if (!a || !b || a === b) { setErr("Pick two different documents."); return; }
    setBusy(true); setErr("");
    try { setResult(await api("/api/compare", { method: "POST", body: JSON.stringify({ doc_a_id: a, doc_b_id: b }) })); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <div>
      <div className="card" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
        <div style={{ flex: 1, minWidth: 220 }}><label className="small muted">Document A</label>
          <select value={a} onChange={(e) => setA(e.target.value)}>{(docs || []).map((d: any) => <option key={d.id} value={d.id}>{d.title}</option>)}</select></div>
        <div style={{ flex: 1, minWidth: 220 }}><label className="small muted">Document B</label>
          <select value={b} onChange={(e) => setB(e.target.value)}>{(docs || []).map((d: any) => <option key={d.id} value={d.id}>{d.title}</option>)}</select></div>
        <button className="btn btn-primary" onClick={run} disabled={busy}>{busy ? "Comparing…" : "Compare"}</button>
      </div>
      <Err msg={err} />
      {result && (
        <div style={{ marginTop: 14 }}>
          <p className="muted small">{result.note}</p>
          {result.conflict_candidates.length > 0 && (
            <div className="card" style={{ marginBottom: 14, borderColor: "var(--amber)" }}>
              <h3>⚠ Conflict candidates ({result.conflict_candidates.length})</h3>
              {result.conflict_candidates.map((c: any) => (
                <p key={c.id} className="small"><strong>{c.topic}</strong> — {c.party}: {c.explanation} <span className="badge badge-warn">{c.status}</span></p>
              ))}
            </div>
          )}
          {result.pairs.map((p: any, i: number) => (
            <div key={i} className="card" style={{ marginBottom: 12 }}>
              <p><strong>Similarity {p.similarity}</strong> — Clause {p.clause_a.clause_no} ({p.clause_a.heading}) vs Clause {p.clause_b.clause_no} ({p.clause_b.heading})</p>
              <div className="grid grid-2">
                <div><strong className="small">{result.doc_a}</strong><p className="small">{p.clause_a.text}</p></div>
                <div><strong className="small">{result.doc_b}</strong><p className="small">{p.clause_b.text}</p></div>
              </div>
              <p className="small muted">Only in A: {p.diff.only_in_a.slice(0, 10).join(", ") || "—"} · Only in B: {p.diff.only_in_b.slice(0, 10).join(", ") || "—"}</p>
            </div>
          ))}
          {result.pairs.length === 0 && <p className="muted">No similar clause pairs found above the similarity threshold.</p>}
        </div>
      )}
    </div>
  );
}

function Conflicts() {
  const { data, reload } = useApi<any[]>("/api/conflicts");
  const [msg, setMsg] = useState("");
  async function act(id: string, action: string) {
    try { await api(`/api/conflicts/${id}/${action}`, { method: "POST" }); setMsg(`Conflict ${action === "confirm" ? "confirmed" : "dismissed"}.`); reload(); }
    catch (e: any) { setMsg(e.message); }
  }
  return (
    <div>
      <p className="muted">Candidates are surfaced for human confirmation. RegLens does not decide which clause governs.</p>
      {msg && <p className="small">{msg}</p>}
      {(data || []).length === 0 && <p className="muted">No conflict candidates yet. Seed demo data (Overview → Admin) to see the Acme termination-penalty candidate.</p>}
      {(data || []).map((c: any) => (
        <div key={c.id} className="card" style={{ marginBottom: 12 }}>
          <p><strong>{c.topic}</strong> — {c.party} <span className="badge badge-warn">{c.status}</span></p>
          <p className="small">{c.explanation}</p>
          <div className="grid grid-2">
            <div><strong className="small">{c.clause_a.document}, Clause {c.clause_a.clause_no}</strong><p className="small">{c.clause_a.text}</p></div>
            <div><strong className="small">{c.clause_b.document}, Clause {c.clause_b.clause_no}</strong><p className="small">{c.clause_b.text}</p></div>
          </div>
          {c.status === "candidate" && (
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" onClick={() => act(c.id, "confirm")}>Confirm conflict</button>
              <button className="btn" onClick={() => act(c.id, "dismiss")}>Dismiss</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Obligations() {
  const [party, setParty] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [dueBefore, setDueBefore] = useState("");
  const [dueAfter, setDueAfter] = useState("");
  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (party) p.set("party", party);
    if (type) p.set("obligation_type", type);
    if (status) p.set("status", status);
    if (dueBefore) p.set("due_before", dueBefore);
    if (dueAfter) p.set("due_after", dueAfter);
    return p.toString();
  }, [party, type, status, dueBefore, dueAfter]);
  const { data } = useApi<any[]>(`/api/obligations?${query}`, [query]);
  const [openClause, setOpenClause] = useState<any | null>(null);
  return (
    <div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <input placeholder="Filter by party" value={party} onChange={(e) => setParty(e.target.value)} style={{ maxWidth: 200 }} />
        <select value={type} onChange={(e) => setType(e.target.value)} style={{ maxWidth: 180 }}>
          <option value="">All types</option>
          {["payment", "termination", "delivery", "notice", "compliance", "other"].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 160 }}>
          <option value="">All statuses</option>
          {["active", "fulfilled", "overdue", "superseded"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="small muted">Due after <input type="date" value={dueAfter} onChange={(e) => setDueAfter(e.target.value)} style={{ width: 150 }} /></label>
        <label className="small muted">Due before <input type="date" value={dueBefore} onChange={(e) => setDueBefore(e.target.value)} style={{ width: 150 }} /></label>
        <button className="btn" onClick={async () => {
          const blob = await apiBlob(`/api/obligations/export`);
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a"); a.href = url; a.download = "obligation-register.csv"; a.click();
          URL.revokeObjectURL(url);
        }}>Export CSV</button>
      </div>
      <div className="card" style={{ padding: 0, overflow: "auto" }}>
        <table><thead><tr><th>Document</th><th>Party</th><th>Obligation</th><th>Type</th><th>Effective</th><th>Due</th><th>Penalty</th><th>Status</th><th>Clause</th></tr></thead>
          <tbody>{(data || []).map((o: any) => (
            <tr key={o.id}>
              <td>{o.document}</td><td>{o.party}</td><td>{o.obligation}</td><td>{o.type}</td>
              <td>{o.effective_date || "—"}</td><td>{o.due_date || "—"}</td><td>{o.penalty || "—"}</td>
              <td>{o.status}</td>
              <td><button className="btn small" onClick={() => setOpenClause(o)}>§{o.source_clause_no}</button></td>
            </tr>
          ))}</tbody>
        </table>
        {(data || []).length === 0 && <p className="muted" style={{ padding: 16 }}>No obligations match these filters.</p>}
      </div>
      {openClause && <ClauseModal docId={openClause.document_id} clauseId={openClause.clause_id} onClose={() => setOpenClause(null)} />}
    </div>
  );
}

function Graph() {
  const { data } = useApi<any>("/api/graph");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [sel, setSel] = useState<any | null>(null);
  const [openClause, setOpenClause] = useState<any | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const nodes = data?.nodes || [];
  const edges = data?.edges || [];
  const pos = useMemo(() => {
    const m: Record<string, { x: number; y: number }> = {};
    const byType: Record<string, any[]> = {};
    nodes.forEach((n: any) => { (byType[n.type] = byType[n.type] || []).push(n); });
    const types = Object.keys(byType);
    types.forEach((t, ti) => {
      byType[t].forEach((n: any, i: number) => {
        const angle = (i / Math.max(byType[t].length, 1)) * Math.PI * 2;
        const r = 90 + ti * 110;
        m[n.id] = { x: 400 + r * Math.cos(angle), y: 300 + r * Math.sin(angle) };
      });
    });
    return m;
  }, [nodes]);
  const colors: Record<string, string> = { Document: "#0b1f3a", Clause: "#2563eb", Party: "#15803d", Obligation: "#b45309", DateEvent: "#7c3aed", Regulation: "#be185d" };
  return (
    <div>
      <p className="muted small">Nodes: Document · Clause · Party · Obligation · DateEvent · Regulation. Edges: CONTAINS · BINDS · IMPOSES · AMENDS · SUPERSEDES · REFERENCES · CONFLICTS_WITH (candidates, not verdicts). Drag to pan, scroll or use buttons to zoom, click a node to explore.</p>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <button className="btn" onClick={() => setZoom((z) => Math.min(2.5, z + 0.2))}>Zoom +</button>
        <button className="btn" onClick={() => setZoom((z) => Math.max(0.4, z - 0.2))}>Zoom −</button>
        <button className="btn" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>Reset view</button>
        <span className="small muted">{nodes.length} nodes · {edges.length} edges</span>
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <svg width="100%" height="560" viewBox="0 0 800 600"
          onMouseDown={(e) => { dragRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }; }}
          onMouseMove={(e) => { if (dragRef.current) setPan({ x: e.clientX - dragRef.current.x, y: e.clientY - dragRef.current.y }); }}
          onMouseUp={() => { dragRef.current = null; }}
          onMouseLeave={() => { dragRef.current = null; }}
          onWheel={(e) => { e.preventDefault(); setZoom((z) => Math.min(2.5, Math.max(0.4, z - e.deltaY * 0.001))); }}>
          <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
            {edges.map((e: any) => {
              const a = pos[e.source], b = pos[e.target];
              if (!a || !b) return null;
              return <line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={e.rel === "CONFLICTS_WITH" ? "#b45309" : e.rel === "SUPERSEDES" ? "#b91c1c" : "#94a3b8"} strokeWidth={e.rel === "CONFLICTS_WITH" ? 2.5 : 1.2} strokeDasharray={e.rel === "SUPERSEDES" ? "5,4" : undefined} />;
            })}
            {nodes.map((n: any) => {
              const p = pos[n.id];
              if (!p) return null;
              return (
                <g key={n.id} transform={`translate(${p.x},${p.y})`} onClick={() => setSel(n)} style={{ cursor: "pointer" }}>
                  <circle r={n.type === "Document" ? 14 : 9} fill={colors[n.type] || "#64748b"} stroke={sel?.id === n.id ? "#000" : "#fff"} strokeWidth={2} />
                  <text y={22} textAnchor="middle" fontSize={11} fill="var(--ink)">{(n.label || "").slice(0, 26)}</text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      {sel && (
        <div className="card" style={{ marginTop: 12 }}>
          <strong>{sel.type}: {sel.label}</strong>
          <p className="small muted">Connected edges:</p>
          {edges.filter((e: any) => e.source === sel.id || e.target === sel.id).map((e: any) => (
            <p key={e.id} className="small">• {e.rel}: {(nodes.find((n: any) => n.id === (e.source === sel.id ? e.target : e.source)) || {}).label || "?"}</p>
          ))}
          {sel.type === "Clause" && <button className="btn" onClick={() => setOpenClause(sel)}>Open source clause</button>}
        </div>
      )}
      {openClause && <ClauseModal docId={""} clauseId={openClause.id} onClose={() => setOpenClause(null)} />}
    </div>
  );
}

function History() {
  const { data } = useApi<any[]>("/api/history");
  const [open, setOpen] = useState<any | null>(null);
  return (
    <div>
      {(data || []).length === 0 && <p className="muted">No questions yet — ask something in AI Ask.</p>}
      {(data || []).map((q: any) => (
        <div key={q.id} className="card" style={{ marginBottom: 12 }}>
          <p><strong>{q.question}</strong> <span className={`badge ${q.status === "stale" ? "badge-warn" : q.status === "abstained" ? "badge-warn" : "badge-ok"}`}>{q.status.toUpperCase()}</span>
            {q.status === "stale" && <span className="small muted"> — a cited document was updated after this answer</span>}</p>
          <p className="small muted">{q.created_at} · confidence {q.confidence} · {q.mode} · {q.tokens} tokens · ${q.cost_usd}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" onClick={() => setOpen(q)}>View answer &amp; citations</button>
            {q.status !== "abstained" && <button className="btn" onClick={async () => {
              const blob = await apiBlob("/api/evidence-pack", { method: "POST", body: JSON.stringify({ question_id: q.id }) });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a"); a.href = url; a.download = `evidence-pack-${q.id.slice(0, 8)}.pdf`; a.click();
              URL.revokeObjectURL(url);
            }}>Evidence pack (PDF)</button>}
          </div>
        </div>
      ))}
      {open && (
        <Modal onClose={() => setOpen(null)}>
          <h2>Answer</h2>
          <p className="muted small">{open.question} — {open.status} · model {open.model || "extractive"} · prompt {open.prompt_version}</p>
          <p style={{ whiteSpace: "pre-wrap" }}>{open.answer}</p>
          <h3>Citations</h3>
          {(open.citations || []).map((c: any) => (
            <div key={c.clause_id} className="citation">
              <strong>[C{c.citation_no}] {c.document_title} (v{c.version}), Clause {c.clause_no} — {c.heading} (p. {c.page_ref})</strong>
              <blockquote>{c.text}</blockquote>
            </div>
          ))}
        </Modal>
      )}
    </div>
  );
}

function Evidence() {
  const { data } = useApi<any[]>("/api/history");
  const answered = (data || []).filter((q: any) => q.status !== "abstained");
  return (
    <div>
      <p className="muted">Evidence packs bundle the question, answer, cited clauses, document versions, timestamps and audit reference into a PDF a second reviewer can file without opening RegLens.</p>
      {answered.length === 0 && <p className="muted">No answered questions yet.</p>}
      {answered.map((q: any) => (
        <div key={q.id} className="card" style={{ marginBottom: 10, display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div><strong>{q.question}</strong><p className="small muted" style={{ margin: 0 }}>{q.created_at} · {q.status} · {q.citations?.length || 0} citations</p></div>
          <button className="btn" onClick={async () => {
            const blob = await apiBlob("/api/evidence-pack", { method: "POST", body: JSON.stringify({ question_id: q.id }) });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a"); a.href = url; a.download = `evidence-pack-${q.id.slice(0, 8)}.pdf`; a.click();
            URL.revokeObjectURL(url);
          }}>Download PDF</button>
        </div>
      ))}
    </div>
  );
}

function Admin() {
  const [tab, setTab] = useState<"eval" | "users" | "health" | "audit">("eval");
  const { data: users, reload: reloadUsers } = useApi<any[]>("/api/admin/users");
  const { data: health } = useApi<any>("/api/admin/health");
  const { data: audit } = useApi<any[]>("/api/admin/audit?limit=50");
  const { data: latest, reload: reloadEval } = useApi<any>("/api/admin/evals/latest");
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState("");
  async function runEval() {
    setRunning(true); setErr("");
    try { await api("/api/admin/evals/run", { method: "POST" }); reloadEval(); }
    catch (e: any) { setErr(e.message); } finally { setRunning(false); }
  }
  async function setRole(uid: string, role: string) {
    await api(`/api/admin/users/${uid}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
    reloadUsers();
  }
  const scores = latest?.run ? latest.scores : null;
  return (
    <div>
      <div className="tabs">
        {(["eval", "users", "health", "audit"] as const).map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t === "eval" ? "Evaluation & Analytics" : t === "users" ? "User Management" : t === "health" ? "Ingestion Health" : "Audit Logs"}</button>
        ))}
      </div>
      {tab === "eval" && (
        <div>
          <div className="card" style={{ marginBottom: 14 }}>
            <h3>Golden-set evaluation</h3>
            <p className="muted small">47 cases (39 answerable, 8 unanswerable) scored with the real retrieval + faithfulness code. Runs the four-way ablation and stores the result.</p>
            <button className="btn btn-primary" onClick={runEval} disabled={running}>{running ? "Running evaluation…" : "Run evaluation"}</button>
            <Err msg={err} />
            {latest?.run && <p className="small muted" style={{ marginTop: 8 }}>Latest run: {latest.created_at} · dataset {latest.dataset_version} · mode {latest.model} · prompt {latest.prompt_version}</p>}
          </div>
          {scores ? (
            <div className="card" style={{ padding: 0, overflow: "auto" }}>
              <table><thead><tr><th>Retrieval mode</th><th>Precision@5</th><th>Recall@5</th><th>MRR</th><th>Faithfulness</th><th>Answer relevancy</th><th>Correct abstention</th></tr></thead>
                <tbody>{Object.entries(scores.ablation || {}).map(([mode, s]: any) => (
                  <tr key={mode}><td><strong>{mode}</strong></td><td>{s["context_precision@5"]}</td><td>{s["context_recall@5"]}</td><td>{s.mrr}</td><td>{s.faithfulness}</td><td>{s.answer_relevancy}</td><td>{s.correct_abstention_rate}</td></tr>
                ))}</tbody></table>
              <p className="small muted" style={{ padding: 12 }}>{scores.note}</p>
              {scores.per_category_context_recall_hybrid_graph && (
                <p className="small" style={{ padding: "0 12px 12px" }}>Per-category recall (hybrid+graph): {Object.entries(scores.per_category_context_recall_hybrid_graph).map(([k, v]: any) => `${k} ${v}`).join(" · ")}</p>
              )}
            </div>
          ) : <p className="muted">No evaluation run yet — run one above.</p>}
        </div>
      )}
      {tab === "users" && (
        <div className="card" style={{ padding: 0, overflow: "auto" }}>
          <table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Verified</th><th></th></tr></thead>
            <tbody>{(users || []).map((u: any) => (
              <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.email_verified ? "Yes" : "No"}</td>
                <td><select value={u.role} onChange={(e) => setRole(u.id, e.target.value)} style={{ width: 130 }}>
                  {["admin", "reviewer", "viewer"].map((r) => <option key={r} value={r}>{r}</option>)}
                </select></td></tr>
            ))}</tbody></table>
        </div>
      )}
      {tab === "health" && health && (
        <div className="card">
          <h3>Documents by status</h3>
          <p>{Object.entries(health.documents_by_status || {}).map(([k, v]: any) => `${k}: ${v}`).join(" · ")}</p>
          <p className="small muted">Users: {health.users} · Questions: {health.questions} · Mode: {health.mode}</p>
          {health.failed.length > 0 && health.failed.map((f: any) => (
            <p key={f.id} className="small"><span className="badge badge-bad">Failed</span> {f.title} — {f.error}</p>
          ))}
          {health.failed.length === 0 && <p className="small muted">No failed ingestions.</p>}
        </div>
      )}
      {tab === "audit" && (
        <div className="card" style={{ padding: 0, overflow: "auto" }}>
          <table><thead><tr><th>Time</th><th>Action</th><th>Object</th><th>Detail</th></tr></thead>
            <tbody>{(audit || []).map((a: any) => (
              <tr key={a.id}><td className="small">{a.created_at}</td><td>{a.action}</td><td className="small">{a.object_type} {a.object_id.slice(0, 8)}</td><td className="small">{a.detail}</td></tr>
            ))}</tbody></table>
        </div>
      )}
    </div>
  );
}

function Settings({ user, onUser, theme, toggleTheme, onLogout }: any) {
  const [name, setName] = useState(user.name);
  const [cur, setCur] = useState("");
  const [npw, setNpw] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  async function saveProfile() {
    // Profile name update is not a separate endpoint in v1; verify-email stub + password change are.
    setMsg("Profile editing (name) is not a v1 endpoint — name is shown from registration. Use change password below, or theme toggle.");
  }
  async function changePw() {
    setErr(""); setMsg("");
    try { await api("/api/auth/change-password", { method: "POST", body: JSON.stringify({ current_password: cur, new_password: npw }) }); setMsg("Password changed."); setCur(""); setNpw(""); }
    catch (e: any) { setErr(e.message); }
  }
  async function verify() {
    try { const r = await api("/api/auth/verify-email", { method: "POST" }); setMsg(r.note || "Verified."); onUser({ ...user, email_verified: true }); }
    catch (e: any) { setErr(e.message); }
  }
  return (
    <div className="grid grid-2">
      <div className="card">
        <h3>Profile</h3>
        <dl className="kv"><dt>Name</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email}</dd><dt>Role</dt><dd>{user.role}</dd><dt>Email verified</dt><dd>{user.email_verified ? "Yes" : "No (stub — click Verify below)"}</dd></dl>
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
          <button className="btn" onClick={saveProfile}>Save</button>
          <button className="btn" onClick={verify}>Verify email (stub)</button>
        </div>
      </div>
      <div className="card">
        <h3>Change password</h3>
        <input type="password" placeholder="Current password" value={cur} onChange={(e) => setCur(e.target.value)} style={{ marginBottom: 8 }} />
        <input type="password" placeholder="New password (min 8 chars)" value={npw} onChange={(e) => setNpw(e.target.value)} style={{ marginBottom: 8 }} />
        <button className="btn btn-primary" onClick={changePw}>Change password</button>
        <Err msg={err} />{msg && <p style={{ color: "var(--green)" }}>{msg}</p>}
      </div>
      <div className="card">
        <h3>Appearance</h3>
        <p className="muted small">Current theme: {theme}</p>
        <button className="btn" onClick={toggleTheme}>Switch to {theme === "light" ? "dark" : "light"} mode</button>
      </div>
      <div className="card">
        <h3>Session</h3>
        <p className="muted small">Tokens are stateless JWTs (7-day expiry). Logout clears the token on this device.</p>
        <button className="btn" onClick={onLogout}>Logout</button>
      </div>
    </div>
  );
}

// ---------- Root ----------
export default function App() {
  const { theme, toggle } = useTheme();
  const [route, setRoute] = useState<"landing" | "auth" | "app">(savedToken() ? "app" : "landing");
  const [user, setUser] = useState<any>(null);
  const [view, setView] = useState<View>("overview");
  const [err, setErr] = useState("");
  // Sidebar: a drawer on mobile (navOpen), collapsible on desktop (navHidden, remembered).
  const [navOpen, setNavOpen] = useState(false);
  const [navHidden, setNavHidden] = useState(localStorage.getItem("reglens_nav_hidden") === "1");
  useEffect(() => { localStorage.setItem("reglens_nav_hidden", navHidden ? "1" : "0"); }, [navHidden]);
  useEffect(() => {
    document.body.style.overflow = navOpen ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setNavOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);
  const isMobile = () => window.matchMedia("(max-width: 860px)").matches;
  const toggleNav = () => (isMobile() ? setNavOpen((o) => !o) : setNavHidden((h) => !h));

  useEffect(() => {
    if (savedToken()) {
      api("/api/auth/me").then((u) => { setUser(u); setRoute("app"); })
        .catch(() => { saveToken(null); setRoute("landing"); });
    }
  }, []);

  function logout() {
    api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    saveToken(null); setUser(null); setRoute("landing");
  }

  if (route === "landing") return <Landing onStart={() => setRoute("auth")} onLogin={() => setRoute("auth")} />;
  if (route === "auth") return <Auth onAuthed={(u) => { setUser(u); setRoute("app"); setView("overview"); }} goLanding={() => setRoute("landing")} />;
  if (!user) return <p style={{ padding: 24 }}>Loading session…</p>;

  return (
    <div className={`shell${navHidden ? " nav-hidden" : ""}${navOpen ? " nav-open" : ""}`}>
      <header className="mobile-bar">
        <button className="icon-btn" onClick={() => setNavOpen(true)} aria-label="Open menu"><Icon name="menu" size={20} /></button>
        <div className="logo" style={{ fontSize: 16 }}>Reg<span>Lens</span></div>
        <span className="avatar" style={{ marginLeft: "auto", width: 30, height: 30, fontSize: 12 }}>{(user.name || user.email || "?").trim().split(/\s+/).map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
      </header>
      <div className="nav-backdrop" onClick={() => setNavOpen(false)} />
      <aside className="sidebar" aria-label="Main navigation">
        <div style={{ display: "flex", alignItems: "center" }}>
          <div className="logo">Reg<span>Lens</span></div>
          <button className="sidebar-close" onClick={() => setNavOpen(false)} aria-label="Close menu"><Icon name="x" size={18} /></button>
        </div>
        {NAV_GROUPS.map(([group, views]) => (
          <div key={group}>
            <div className="nav-group">{group}</div>
            {views.map((v) => (
              <button key={v} className={view === v ? "active" : ""} onClick={() => { setView(v); setNavOpen(false); window.scrollTo(0, 0); }}>
                <Icon name={NAV_ICON[v]} size={17} />{NAV.find(([x]) => x === v)?.[1]}
              </button>
            ))}
          </div>
        ))}
        <div className="user-box">
          <span className="avatar">{(user.name || user.email || "?").trim().split(/\s+/).map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
          <div className="user-info">
            <div className="name">{user.name}</div>
            <div className="meta">{user.email}<span className="role-pill">{user.role}</span></div>
          </div>
          <div className="user-actions">
            <button onClick={toggle} title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"} aria-label="Toggle theme"><Icon name="moon" size={16} /></button>
            <button onClick={logout} title="Logout" aria-label="Logout"><Icon name="logout" size={16} /></button>
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <button className="icon-btn nav-toggle" onClick={toggleNav} aria-label={navHidden ? "Show sidebar" : "Hide sidebar"} title={navHidden ? "Show sidebar" : "Hide sidebar"}>
            <Icon name="panel" size={18} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1>{NAV.find(([v]) => v === view)?.[1]}</h1>
            <p className="sub">{VIEW_SUB[view]}</p>
          </div>
          {view === "admin" && user.role !== "admin" && <span className="badge badge-warn">Admin only — you are {user.role}; evaluation &amp; user management are restricted.</span>}
        </div>
        <Err msg={err} />
        {view === "overview" && <Overview user={user} />}
        {view === "library" && <Library />}
        {view === "upload" && (user.role === "viewer" ? <p className="muted">Viewers cannot upload documents. Ask an Admin or Reviewer to upload, or ask for a role change.</p> : <Upload />)}
        {view === "ask" && <Ask />}
        {view === "compare" && <Compare />}
        {view === "conflicts" && <Conflicts />}
        {view === "obligations" && <Obligations />}
        {view === "graph" && <Graph />}
        {view === "history" && <History />}
        {view === "evidence" && <Evidence />}
        {view === "admin" && (user.role === "admin" ? <Admin /> : <p className="muted">Admin only. You are signed in as {user.role} — evaluation runs, user management, ingestion health and audit logs need the Admin role.</p>)}
        {view === "settings" && <Settings user={user} onUser={setUser} theme={theme} toggleTheme={toggle} onLogout={logout} />}
      </main>
    </div>
  );
}
