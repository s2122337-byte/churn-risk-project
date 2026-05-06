import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, Tooltip, LineChart,
         Line, CartesianGrid, ResponsiveContainer, Legend } from 'recharts';

const API = 'http://localhost:8000/api';

function RiskBadge({ level }) {
  const colors = { High: '#ef4444', Medium: '#f97316', Low: '#22c55e' };
  return (
    <span style={{ background: colors[level], color: '#fff',
      padding: '2px 10px', borderRadius: 12, fontSize: 12 }}>
      {level}
    </span>
  );
}

export default function App() {
  const [clients, setClients] = useState([]);
  const [factors, setFactors] = useState([]);
  const [forecast, setForecast] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [tab, setTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/clients`),
      axios.get(`${API}/factors`),
      axios.get(`${API}/revenue-forecast`),
      axios.get(`${API}/strategies`),
    ]).then(([c, f, r, s]) => {
      setClients(c.data);
      setFactors(f.data);
      setForecast(r.data);
      setStrategies(s.data);
      setLoading(false);
    });
  }, []);

  const highRisk = clients.filter(c => c.risk_level === 'High').length;
  const totalRevenue = clients.reduce((s, c) => s + (c.monthly_spend || 0), 0);

  if (loading) return <div style={styles.loading}>Loading dashboard...</div>;

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <h1 style={styles.title}>🔍 Client Churn Risk Dashboard</h1>
        <p style={{ color: '#94a3b8' }}>IT Managed Services — 200 Enterprise Clients</p>
      </header>

      {/* KPI Cards */}
      <div style={styles.kpiRow}>
        {[
          { label: 'Total Clients', value: clients.length, color: '#3b82f6' },
          { label: 'High Risk', value: highRisk, color: '#ef4444' },
          { label: 'Monthly Revenue', value: `$${(totalRevenue/1000).toFixed(0)}K`, color: '#22c55e' },
          { label: 'Churn Rate', value: `${((highRisk/clients.length)*100).toFixed(1)}%`, color: '#f97316' },
        ].map(k => (
          <div key={k.label} style={{ ...styles.kpiCard, borderTop: `4px solid ${k.color}` }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: k.color }}>{k.value}</div>
            <div style={{ color: '#94a3b8', fontSize: 13 }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {['dashboard', 'clients', 'forecast', 'strategies'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ ...styles.tab, ...(tab === t ? styles.activeTab : {}) }}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && (
        <div style={styles.grid2}>
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Top Churn Factors</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={factors} layout="vertical">
                <XAxis type="number" />
                <YAxis type="category" dataKey="factor" width={120} />
                <Tooltip />
                <Bar dataKey="importance" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Revenue Forecast (12 months)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={forecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" label={{ value: 'Month', position: 'bottom' }} />
                <YAxis />
                <Tooltip formatter={(v) => `$${(v/1000).toFixed(0)}K`} />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#22c55e" strokeWidth={2} />
                <Line type="monotone" dataKey="churned" stroke="#ef4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'clients' && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Client Risk Table (Top 50 High Risk First)</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr style={{ background: '#1e293b' }}>
                  {['Client', 'Risk Level', 'Churn %', 'Monthly Spend', 'Support Tickets', 'Last Login'].map(h => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...clients]
                  .sort((a, b) => b.churn_probability - a.churn_probability)
                  .slice(0, 50)
                  .map(c => (
                  <tr key={c.client_id} style={styles.tr}>
                    <td style={styles.td}>{c.client_name}</td>
                    <td style={styles.td}><RiskBadge level={c.risk_level} /></td>
                    <td style={styles.td}>{(c.churn_probability * 100).toFixed(1)}%</td>
                    <td style={styles.td}>${c.monthly_spend?.toFixed(0)}</td>
                    <td style={styles.td}>{c.support_tickets}</td>
                    <td style={styles.td}>{c.last_login_days} days ago</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'forecast' && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>12-Month Revenue Forecast</h3>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={forecast}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" label={{ value: 'Month', position: 'insideBottom', offset: -5 }} />
              <YAxis tickFormatter={v => `$${(v/1000).toFixed(0)}K`} />
              <Tooltip formatter={(v) => `$${(v/1000).toFixed(1)}K`} />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#22c55e" strokeWidth={3} name="Total Revenue" />
              <Line type="monotone" dataKey="churned" stroke="#ef4444" strokeWidth={2} name="Churned Revenue" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {tab === 'strategies' && (
        <div style={styles.grid2}>
          {strategies.map(s => (
            <div key={s.title} style={styles.stratCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ color: '#e2e8f0', margin: 0 }}>{s.title}</h4>
                <span style={{ color: '#22c55e', fontWeight: 700 }}>-{s.churn_reduction}</span>
              </div>
              <p style={{ color: '#94a3b8', fontSize: 13, margin: '8px 0' }}>{s.description}</p>
              <span style={{ background: s.impact === 'High' ? '#166534' : '#854d0e',
                color: '#fff', padding: '2px 8px', borderRadius: 8, fontSize: 12 }}>
                {s.impact} Impact
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  app: { background: '#0f172a', minHeight: '100vh', color: '#e2e8f0', fontFamily: 'Arial, sans-serif', padding: 24 },
  header: { marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 700, color: '#f8fafc', margin: 0 },
  loading: { background: '#0f172a', color: '#fff', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 },
  kpiRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 },
  kpiCard: { background: '#1e293b', borderRadius: 12, padding: 20 },
  tabs: { display: 'flex', gap: 8, marginBottom: 24 },
  tab: { padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1e293b', color: '#94a3b8', cursor: 'pointer', fontSize: 14 },
  activeTab: { background: '#3b82f6', color: '#fff' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 },
  card: { background: '#1e293b', borderRadius: 12, padding: 20 },
  cardTitle: { color: '#f8fafc', marginTop: 0, fontSize: 16 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { padding: '10px 12px', textAlign: 'left', color: '#94a3b8', fontWeight: 600 },
  td: { padding: '8px 12px', borderBottom: '1px solid #334155', color: '#e2e8f0' },
  tr: { background: '#1e293b' },
  stratCard: { background: '#1e293b', borderRadius: 12, padding: 20, border: '1px solid #334155' },
};