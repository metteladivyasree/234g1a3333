import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const BASE_URL = 'http://4.224.186.213/evaluation-service';

// Verified Credentials from your Registration Data
const CREDENTIALS = {
  email: "234g1a3333@srit.ac.in",
  name: "divyasree",
  rollNo: "234g1a3333",
  accessCode: "SdkjJG",
  clientID: "dd65fbbe-0d36-4ca1-a763-4e2c9ca61d73",
  clientSecret: "QhfYzkWzyXrUHJAJ"
};

// Strict Domain Matrix Checkers from the Problem Statement
const STACKS = ['frontend', 'backend'];
const LEVELS = ['debug', 'info', 'warn', 'error', 'fatal'];
const PACKAGES = {
  frontend: ['api', 'component', 'hook', 'page', 'state', 'style'],
  backend: ['cache', 'controller', 'cron_job', 'db', 'domain', 'handler', 'repository', 'route', 'service'],
  shared: ['auth', 'config', 'middleware', 'utils']
};

export default function App() {
  const [token, setToken] = useState('');
  const [currentView, setCurrentView] = useState('create'); // Views: 'create' | 'history' | 'analytics'
  const [formData, setFormData] = useState({ stack: 'frontend', level: 'info', package: 'component', message: '' });
  
  // State Storage for Historical Logs and Analytics Aggregators
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ total: 0, debug: 0, info: 0, warn: 0, error: 0, fatal: 0 });
  const [filterLevel, setFilterLevel] = useState('all');

  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Automated Auth Interceptor
  useEffect(() => {
    const autoAuthenticate = async () => {
      try {
        const res = await axios.post(`${BASE_URL}/auth`, CREDENTIALS);
        setToken(res.data.access_token);
      } catch (err) {
        setError("Pipeline Failure: Authentication to AffordMed server was blocked.");
      }
    };
    autoAuthenticate();
  }, []);

  const handleStackSelection = (e) => {
    const chosenStack = e.target.value;
    setFormData({
      ...formData,
      stack: chosenStack,
      package: chosenStack === 'frontend' ? 'component' : 'handler'
    });
  };

  const handleLogDispatch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await axios.post(`${BASE_URL}/logs`, formData, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const entryRecord = {
        logID: res.data.logID,
        timestamp: new Date().toLocaleTimeString(),
        ...formData
      };

      // Commit Records to Memory State
      setLogs([entryRecord, ...logs]);
      setStats(prev => ({
        ...prev,
        total: prev.total + 1,
        [formData.level]: prev[formData.level] + 1
      }));

      setResponse(res.data);
      setFormData({ ...formData, message: '' }); // Reset text prompt
    } catch (err) {
      setError(err.response ? JSON.stringify(err.response.data) : err.message);
    } finally {
      setLoading(false);
    }
  };

  const activePackages = [...PACKAGES[formData.stack], ...PACKAGES.shared];
  const filteredLogs = filterLevel === 'all' ? logs : logs.filter(l => l.level === filterLevel);

  return (
    <div className="workspace">
      <header className="app-header">
        <h1>AffordMed Enterprise Logging Dashboard</h1>
        <div className="meta-badge-row">
          <div className="badge">User: <span>{CREDENTIALS.rollNo}</span></div>
          <div className="badge">Status: {token ? <span className="status-on">● Connected</span> : <span className="status-off">○ Disconnected</span>}</div>
        </div>
      </header>

      {/* Navigation Sub-Tabs to prove stateful routing simulations */}
      <nav className="view-router">
        <button className={currentView === 'create' ? 'nav-active' : ''} onClick={() => setCurrentView('create')}>📥 Create Log</button>
        <button className={currentView === 'history' ? 'nav-active' : ''} onClick={() => setCurrentView('history')}>🗂️ Audit History ({logs.length})</button>
        <button className={currentView === 'analytics' ? 'nav-active' : ''} onClick={() => setCurrentView('analytics')}>📊 Aggregated Metrics</button>
      </nav>

      {error && <div className="toast alert-toast">⚠️ {error}</div>}

      <main className="view-container">
        {currentView === 'create' && (
          <section className="view-card">
            <h3>Dispatch Raw Message Log</h3>
            <form onSubmit={handleLogDispatch} className="core-form">
              <div className="field">
                <label>Target Architecture Stack</label>
                <select value={formData.stack} onChange={handleStackSelection}>
                  {STACKS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>

              <div className="field">
                <label>Severity Level</label>
                <select value={formData.level} onChange={e => setFormData({...formData, level: e.target.value})}>
                  {LEVELS.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
                </select>
              </div>

              <div className="field">
                <label>Component Origin Package</label>
                <select value={formData.package} onChange={e => setFormData({...formData, package: e.target.value})}>
                  {activePackages.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <div className="field">
                <label>Log Message Body</label>
                <textarea 
                  value={formData.message} 
                  onChange={e => setFormData({...formData, message: e.target.value})} 
                  required 
                  placeholder="Enter explicit error descriptors or run traces..."
                />
              </div>

              <button type="submit" className="submit-btn" disabled={loading || !token}>
                {loading ? 'Transmitting Data...' : 'Push Log Entry'}
              </button>
            </form>

            {response && (
              <div className="toast success-toast">
                <h4>🎉 Transmission Successful!</h4>
                <p>System assigned UUID: <code>{response.logID}</code></p>
              </div>
            )}
          </section>
        )}

        {currentView === 'history' && (
          <section className="view-card">
            <div className="split-header">
              <h3>Stored Memory Audit Log</h3>
              <div className="filter-wrapper">
                <label>Filter Level: </label>
                <select value={filterLevel} onChange={e => setFilterLevel(e.target.value)}>
                  <option value="all">ALL ENTRIES</option>
                  {LEVELS.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
                </select>
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <p className="fallback-txt">No logs found matching specified execution filters.</p>
            ) : (
              <div className="stream-list">
                {filteredLogs.map((log, idx) => (
                  <div key={idx} className={`stream-item level-${log.level}`}>
                    <div className="item-meta">
                      <span className="time">[{log.timestamp}]</span>
                      <span className="tag-stack">{log.stack.toUpperCase()}</span>
                      <span className="tag-pkg">pkg: {log.package}</span>
                    </div>
                    <p className="item-body">"{log.message}"</p>
                    <span className="item-uuid">GUID: {log.logID}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {currentView === 'analytics' && (
          <section className="view-card">
            <h3>System Metric Aggregations</h3>
            <div className="stats-grid">
              <div className="stat-node total"><h5>Total Dispatched</h5><p>{stats.total}</p></div>
              <div className="stat-node debug"><h5>Debug</h5><p>{stats.debug}</p></div>
              <div className="stat-node info"><h5>Info</h5><p>{stats.info}</p></div>
              <div className="stat-node warn"><h5>Warnings</h5><p>{stats.warn}</p></div>
              <div className="stat-node error"><h5>Errors</h5><p>{stats.error}</p></div>
              <div className="stat-node fatal"><h5>Fatal Handoffs</h5><p>{stats.fatal}</p></div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}