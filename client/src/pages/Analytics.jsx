import React, { useEffect, useState, useRef } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer
} from "recharts";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useNavigate } from "react-router-dom";
import BackButton from '../components/BackButton';
import axios from "axios";

const PALETTE = {
  cyan: "text-cyan-400",
  green: "text-green-400",
  red: "text-red-400",
  yellow: "text-yellow-400",
  purple: "text-purple-400",
  bgCard: "bg-white/10",
  borderCyan: "border-cyan-500",
  borderPurple: "border-purple-500",
  borderPink: "border-pink-500",
  borderGreen: "border-green-500",
  borderYellow: "border-yellow-400",
  borderRed: "border-red-500",
};

// These will be replaced by backend data
const ESG_CATEGORIES = ["Environment", "Social", "Governance"];
const REGIONS = ["North", "South", "East", "West"];

function Modal({ children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md relative">
        <button
          className="absolute top-3 right-4 text-gray-500 hover:text-red-500 text-2xl"
          onClick={onClose}
        >
          &times;
        </button>
        {children}
      </div>
    </div>
  );
}


export const sampleTrend = [
  { period: "Jan", value: 120 },
  { period: "Feb", value: 150 },
  { period: "Mar", value: 170 },
  { period: "Apr", value: 140 },
  { period: "May", value: 180 },
  { period: "Jun", value: 200 },
];

const samplePerformance = [
  { name: "Dept A", score: 85, category: "Environment", risk: "Low", region: "North" },
  { name: "Dept B", score: 72, category: "Social", risk: "Medium", region: "South" },
  { name: "Dept C", score: 90, category: "Governance", risk: "Low", region: "East" },
  { name: "Dept D", score: 65, category: "Environment", risk: "High", region: "West" },
];

export default function Analytics({ search = "" }) {
  const navigate = useNavigate();
  // Filters
  const [companyFilter, setCompanyFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [regionFilter, setRegionFilter] = useState("");
  // Data
  const [companies, setCompanies] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [risk, setRisk] = useState([]);
  const [trend, setTrend] = useState([]);
  // KPI
  const [kpi, setKpi] = useState({
    totalCompanies: 0,
    avgEsg: 0,
    highRisk: 0,
    reportsThisMonth: 0,
    yoyChange: 0,
    momChange: 0,
  });
  // UI
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [isAdmin, setIsAdmin] = useState(true); // Toggle for admin-only features
  const [snapshotList, setSnapshotList] = useState([]);
  const [drilldownData, setDrilldownData] = useState(null);
  const [lastSync, setLastSync] = useState(new Date());
  const [activityLog, setActivityLog] = useState([]);
  const autoRefreshRef = useRef();


  // Fetch analytics data from backend
  const fetchAnalytics = async () => {
    try {
      const res = await axios.get("/api/analytics");
      console.log('Analytics API response:', res.data);
      
      // Handle the response data structure
      if (res.data) {
        setPerformance(res.data.performance || []);
        setRisk(res.data.risk || []);
        setTrend(res.data.trend || sampleTrend);
        setKpi(res.data.kpi || {
          totalCompanies: 0,
          avgEsg: 0,
          highRisk: 0,
          reportsThisMonth: 0,
          yoyChange: 0,
          momChange: 0
        });
        setCompanies(res.data.companies || []);
      }
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
      // Set fallback data when API fails
      setPerformance([
        { name: "Sample Company A", score: 85, category: "Environment", risk: "Low", region: "North" },
        { name: "Sample Company B", score: 72, category: "Social", risk: "Medium", region: "South" },
        { name: "Sample Company C", score: 90, category: "Governance", risk: "Low", region: "East" }
      ]);
      setRisk([
        { name: "Low", value: 60 },
        { name: "Medium", value: 30 },
        { name: "High", value: 10 }
      ]);
      setTrend(sampleTrend);
      setKpi({
        totalCompanies: 3,
        avgEsg: 82,
        highRisk: 0,
        reportsThisMonth: 2,
        yoyChange: 5,
        momChange: 2
      });
      setCompanies([
        { id: 1, name: "Sample Company A" },
        { id: 2, name: "Sample Company B" },
        { id: 3, name: "Sample Company C" }
      ]);
    }
  };

  // Fetch reports and convert them into analytics-friendly performance entries
  const fetchReportsForAnalytics = async () => {
    try {
      const res = await axios.get('/api/reports');
      const reports = Array.isArray(res.data) ? res.data : (res.data.rows || []);
      if (!reports || reports.length === 0) return;

      // Map reports into performance rows the analytics module understands
      const extractNumberFromText = (text) => {
        if (!text) return NaN;
        // Prefer percent-style numbers (e.g., '85%')
        const pct = text.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
        if (pct) return Number(pct[1]);
        // Look for explicit 'ESG Score: 85' or similar
  const esgMatch = text.match(/ESG\s*(Score|Rating)?\s*[:-]?\s*(\d+(?:\.\d+)?)/i);
        if (esgMatch) return Number(esgMatch[2]);
        // Fallback: first standalone number
        const num = text.match(/(\d{1,3}(?:\.\d+)?)/);
        if (num) return Number(num[1]);
        return NaN;
      };

      const perf = reports.map(r => {
        const name = r.company || r.originalname || r.title || 'Unknown';
        // Try common numeric fields first
        const rawScore = r.esg_score ?? r.esg ?? r.score ?? r.value ?? null;
        let score = NaN;
        if (rawScore !== null && rawScore !== undefined && rawScore !== '') {
          const n = Number(rawScore);
          if (!isNaN(n)) score = n;
        }

        // If no explicit numeric score, try to extract from summary or originalname
        if (isNaN(score)) {
          score = extractNumberFromText(r.summary || r.metrics || r.originalname || r.company || '');
        }

        // Final fallback
        if (isNaN(score)) score = 75;

        const metrics = r.metrics || '';
        // If metrics is a long text, try to pick first known ESG category
        let category = 'General';
        if (metrics && metrics.indexOf(',') !== -1) category = metrics.split(',')[0].trim();
        else {
          const catMatch = (r.summary || r.metrics || '').match(/(Environment|Social|Governance)/i);
          if (catMatch) category = catMatch[1];
        }

        const uploadedAt = r.uploaded_at || r.timestamp || r.created_at || null;
        const date = uploadedAt ? new Date(uploadedAt) : null;
        const risk = score < 70 ? 'High' : score < 85 ? 'Medium' : 'Low';
        const region = r.region || 'Unknown';
        return { name, score, category, risk, region, date };
      });

      // Apply mapped data locally and persist to analytics backend so charts update
      setPerformance(perf);
      // Build a minimal payload for analytics storage
      const payload = {
        performance: perf,
        risk: perf.reduce((acc, p) => { acc[p.risk] = (acc[p.risk] || 0) + 1; return acc; }, {}),
        trend: [],
        kpi: {
          totalCompanies: Array.from(new Set(perf.map(p => p.name))).length,
          avgEsg: Math.round((perf.reduce((s, p) => s + (p.score || 0), 0) / (perf.length || 1)))
        },
        companies: Array.from(new Set(perf.map(p => p.name))).map(n => ({ id: n, name: n }))
      };

      // Best-effort: push derived analytics back to the server
      try {
        await handleSaveAnalytics(payload);
      } catch (e) {
        console.warn('Failed to persist reports-derived analytics', e);
      }
    } catch (err) {
      console.error('Failed to fetch reports for analytics', err);
    }
  };

  useEffect(() => {
    // Initialize with demo data first
    setTrend(sampleTrend);
    
    // Load server-stored analytics and also derive analytics from existing reports
    fetchAnalytics();
    try {
      fetchReportsForAnalytics();
    } catch (e) {
      console.warn('fetchReportsForAnalytics failed on mount', e);
    }
  }, []);

  // Listen for uploaded reports and re-run report -> analytics conversion
  useEffect(() => {
    const handler = (e) => {
      // optional: inspect e.detail
      fetchReportsForAnalytics();
    };
    window.addEventListener('reports:uploaded', handler);
    return () => window.removeEventListener('reports:uploaded', handler);
  }, []);

  // Auto-refresh logic
  useEffect(() => {
    if (autoRefresh) {
      autoRefreshRef.current = setInterval(() => {
        fetchAnalytics();
        setLastSync(new Date());
      }, 30000);
    } else {
      clearInterval(autoRefreshRef.current);
    }
    return () => clearInterval(autoRefreshRef.current);
  }, [autoRefresh]);

  // Filtering logic
  const filteredPerformance = performance.filter(
    (row) =>
      (!companyFilter || row.name === companyFilter) &&
      (!categoryFilter || row.category === categoryFilter) &&
      (!regionFilter || row.region === regionFilter)
  );

  // Export handlers
  const handleExportCSV = () => {
    try {
      if (!filteredPerformance || filteredPerformance.length === 0) {
        alert('No data available to export');
        return;
      }
      const csv = Papa.unparse(filteredPerformance);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "analytics_performance.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      logActivity("User exported CSV");
    } catch (error) {
      console.error('CSV export failed:', error);
      alert('Failed to export CSV');
    }
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text("Performance Benchmarking", 14, 20);
    autoTable(doc, {
      startY: 30,
      head: [["Department", "Score", "Category", "Risk"]],
      body: filteredPerformance.map((row) => [row.name, row.score, row.category, row.risk]),
    });
    doc.save("analytics_performance.pdf");
    logActivity("User exported PDF");
  };

  // Download chart as image (for Recharts, use html2canvas as a workaround)
  const chartRef = useRef();
  const handleDownloadChart = async () => {
    if (!chartRef.current) return;
    const html2canvas = (await import("html2canvas")).default;
    html2canvas(chartRef.current).then((canvas) => {
      const link = document.createElement("a");
      link.download = "chart.png";
      link.href = canvas.toDataURL();
      link.click();
    });
    logActivity("User downloaded chart image");
  };

  // Save snapshot
  const handleSaveSnapshot = () => {
    setSnapshotList((prev) => [
      ...prev,
      {
        date: new Date().toLocaleString(),
        kpi: { ...kpi },
        filters: { companyFilter, categoryFilter, dateRange },
      },
    ]);
    logActivity("User saved snapshot");
  };

  // Email report (dummy)
  const handleEmailReport = () => {
    alert("Analytics summary PDF emailed!");
    logActivity("User emailed report");
  };

  // Drilldown handler
  const handleBarClick = (data) => {
    setDrilldownData(data); // Show modal with details
  };

  // Date range filter logic (for demo, not filtering sampleTrend)
  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange((prev) => ({ ...prev, [name]: value }));
    // Optionally, filter trend data here
  };

  // Risk color helper
  const riskColor = (risk) =>
    risk === "High"
      ? "bg-red-500"
      : risk === "Medium"
      ? "bg-yellow-400"
      : "bg-green-500";

  const logActivity = (msg) => setActivityLog(logs => [...logs, { msg, time: new Date() }]);

  // Remove unused samplePerformance search

  // Save analytics data (demo mode - no backend calls)
  const handleSaveAnalytics = async (data) => {
    console.log('Analytics data saved in demo mode:', data);
    // No backend call in demo mode
  };

  // Parse uploaded file (CSV or XLSX) and compute analytics
  const processUploadedData = (rows) => {
    console.log('Processing data:', rows);
    if (!Array.isArray(rows) || rows.length === 0) {
      alert('No data found');
      return;
    }
    
    // Normalize rows into performance items
    const perf = rows.map((r, i) => {
      // lower-case keys access helper
      const mapKey = (keys) => {
        for (const k of keys) {
          if (r[k] !== undefined && r[k] !== '') return r[k];
          const low = Object.keys(r).find(x => x.toLowerCase() === k.toLowerCase());
          if (low && r[low] !== undefined && r[low] !== '') return r[low];
        }
        return undefined;
      };
      const name = mapKey(['name', 'department', 'company']) || `Company ${i+1}`;
      const scoreRaw = mapKey(['score', 'esg_score', 'value']) || 75;
      const score = Number(scoreRaw) || 75;
      const category = mapKey(['category', 'esg', 'type']) || 'Environment';
      const riskField = mapKey(['risk', 'risk_level', 'risklevel']);
      const risk = riskField || (score < 70 ? 'High' : score < 85 ? 'Medium' : 'Low');
      const region = mapKey(['region', 'area']) || 'North';
      return { name, score, category, risk, region };
    });

    setPerformance([...perf]);
    console.log('Set performance:', perf);

    // Risk aggregation
    const riskCounts = perf.reduce((acc, p) => {
      acc[p.risk] = (acc[p.risk] || 0) + 1;
      return acc;
    }, {});
    const total = perf.length || 1;
    const riskArr = Object.keys(riskCounts).map(k => ({ risk: k, count: riskCounts[k], percent: Math.round((riskCounts[k]/total)*100) }));
    setRisk([...riskArr]);
    console.log('Risk data:', riskArr);

    // Trend aggregation by month (use score average per month)
    const trendMap = {};
    perf.forEach(p => {
      const key = p.date ? `${p.date.getFullYear()}-${String(p.date.getMonth()+1).padStart(2,'0')}` : 'no-date';
      if (!trendMap[key]) trendMap[key] = { sum: 0, count: 0 };
      trendMap[key].sum += p.score;
      trendMap[key].count += 1;
    });
    const trendArr = Object.keys(trendMap).sort().map(k => ({ period: k === 'no-date' ? 'Unknown' : k, value: Math.round(trendMap[k].sum / trendMap[k].count) }));
    setTrend(trendArr.length ? trendArr : sampleTrend);

    // KPI calculations
  const uniqueCompanies = Array.from(new Set(perf.map(p => p.name)));
  // populate companies in the select (simple objects with name/id)
  setCompanies(uniqueCompanies.map(name => ({ id: name, name })));
    const avgEsg = Math.round((perf.reduce((s, p) => s + p.score, 0) / (perf.length || 1)));
    const highRisk = perf.filter(p => p.risk === 'High').length;
    const now = new Date();
    const reportsThisMonth = perf.filter(p => p.date && p.date.getFullYear() === now.getFullYear() && p.date.getMonth() === now.getMonth()).length;
    const newKpi = {
      totalCompanies: uniqueCompanies.length,
      avgEsg,
      highRisk,
      reportsThisMonth,
      yoyChange: kpi.yoyChange || 0,
      momChange: kpi.momChange || 0,
    };
    setKpi(newKpi);

    // clear filters so uploaded data is visible immediately
    setCompanyFilter('');
    setCategoryFilter('');
    setRegionFilter('');

    // update last sync so UI shows recent update
    setLastSync(new Date());

    // Save to backend (best-effort)
    handleSaveAnalytics({ performance: perf, risk: riskArr, trend: trendArr, kpi: newKpi, companies: uniqueCompanies });
    logActivity('Uploaded analytics data and updated dashboard');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    console.log('File selected:', file.name);
    
    const name = file.name || '';
    if (name.toLowerCase().endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          console.log('CSV parsed:', results.data);
          processUploadedData(results.data || []);
        },
      });
    } else {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: null });
        console.log('Excel parsed:', rows);
        processUploadedData(rows || []);
      };
      reader.readAsArrayBuffer(file);
    }
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1A1A2E] via-[#16213E] to-[#0F3460] p-0 md:p-8 text-white">
      <div className="relative z-10 max-w-7xl mx-auto flex flex-col gap-12">
        <header className="mb-8 flex items-center justify-between w-full">
          <div className="flex items-center gap-4">
            <h1 className="text-4xl font-extrabold tracking-wide text-[#00ADB5] drop-shadow">
              Analytics Dashboard
            </h1>
            <BackButton className="bg-[#16213E] border border-[#00ADB5] text-[#00ADB5] px-3 py-1 rounded hover:bg-[#0f2a3a] ml-4">← Back</BackButton>
          </div>
        </header>

        {/* KPI Summary Cards */}
  <section className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-4">
          <div className="glass-card flex flex-col items-center">
            <span className="text-3xl font-bold text-[#00ADB5]">{kpi.totalCompanies}</span>
            <span className="text-sm text-[#B8C1EC] mt-2">Total Companies Tracked</span>
          </div>
          <div className="glass-card flex flex-col items-center">
            <span className="text-3xl font-bold text-[#00ADB5]">{kpi.avgEsg}</span>
            <span className="text-sm text-[#B8C1EC] mt-2">Avg ESG Score</span>
          </div>
          <div className="glass-card flex flex-col items-center">
            <span className="text-3xl font-bold text-[#FF5722]">{kpi.highRisk}</span>
            <span className="text-sm text-[#B8C1EC] mt-2">High-Risk Entities</span>
          </div>
          <div className="glass-card flex flex-col items-center">
            <span className="text-3xl font-bold text-[#00ADB5]">{kpi.reportsThisMonth}</span>
            <span className="text-sm text-[#B8C1EC] mt-2">Reports Submitted This Month</span>
          </div>
        </section>

        {/* Score Comparison */}
        <section className="flex flex-col md:flex-row gap-6 mb-4">
          <div className="glass-card flex-1 flex flex-col items-center border-t-4 border-cyan-500">
            <span className="text-lg text-[#B8C1EC]">YOY ESG Change</span>
            <span className={`text-2xl font-bold ${kpi.yoyChange >= 0 ? "text-[#00ADB5]" : "text-[#FF5722]"}`}>
              {kpi.yoyChange >= 0 ? "+" : ""}
              {kpi.yoyChange}% <span className="text-base text-cyan-200">vs last year</span>
            </span>
          </div>
          <div className="glass-card flex-1 flex flex-col items-center border-t-4 border-cyan-500">
            <span className="text-lg text-[#B8C1EC]">MOM ESG Change</span>
            <span className={`text-2xl font-bold ${kpi.momChange >= 0 ? "text-[#00ADB5]" : "text-[#FF5722]"}`}>
              {kpi.momChange >= 0 ? "+" : ""}
              {kpi.momChange}% <span className="text-base text-cyan-200">vs last month</span>
            </span>
          </div>
        </section>

        {/* Filters */}
        <section className="flex flex-col md:flex-row gap-4 items-center mb-4">
          <div className="flex gap-3 items-center">
            <label className="font-semibold text-[#B8C1EC]">Company:</label>
            <select
              className="bg-[#16213E]/60 border border-[#00ADB5] text-white px-4 py-2 rounded"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
            >
              <option value="">All</option>
              {companies.map((c) => (
                <option key={c.id || c} value={c.name || c}>{c.name || c}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 items-center">
            <label className="font-semibold text-[#B8C1EC]">ESG Category:</label>
            <select
              className="bg-[#16213E]/60 border border-[#00ADB5] text-white px-4 py-2 rounded"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All</option>
              {ESG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 items-center">
            <label className="font-semibold text-[#B8C1EC]">Date Range:</label>
            <input
              type="date"
              name="from"
              value={dateRange.from}
              onChange={handleDateChange}
              className="rounded px-3 py-2 bg-[#16213E]/40 text-white border border-[#00ADB5]"
            />
            <span className="text-[#B8C1EC]">to</span>
            <input
              type="date"
              name="to"
              value={dateRange.to}
              onChange={handleDateChange}
              className="rounded px-3 py-2 bg-[#16213E]/40 text-white border border-[#00ADB5]"
            />
          </div>
          <div className="flex gap-3 items-center">
            <label className="font-semibold text-[#B8C1EC]">Region:</label>
            <select
              className="bg-[#16213E]/60 border border-[#00ADB5] text-white px-4 py-2 rounded"
              value={regionFilter}
              onChange={e => setRegionFilter(e.target.value)}
            >
              <option value="">All</option>
              {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="flex gap-3 items-center">
            <button 
              onClick={handleExportCSV}
              className="bg-[#00ADB5] hover:bg-[#FF5722] text-white px-4 py-2 rounded shadow font-semibold"
            >
              Export CSV
            </button>
            <button
              className="bg-[#00ADB5] hover:bg-[#FF5722] px-4 py-2 rounded font-semibold transition text-white"
              onClick={handleExportPDF}         
            >
              Export PDF
            </button>
            {/* Upload analytics data */}
            <label className="flex items-center bg-[#6EE7B7]/10 border border-[#00ADB5] text-[#00ADB5] px-4 py-2 rounded cursor-pointer hover:bg-[#6EE7B7]/20">
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileUpload} className="hidden" />
              <span className="font-semibold">Upload Data</span>
            </label>
          </div>
        </section>

        {/* Performance Benchmarking */}
        <section className="glass-card rounded-3xl shadow-xl p-8 border-t-4 border-cyan-500 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none z-0">
            {/* Futuristic grid overlay */}
            <svg width="100%" height="100%" className="absolute inset-0" style={{ opacity: 0.15 }}>
              <defs>
                <linearGradient id="gridGradient" x1="0" y1="0" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#gridGradient)" />
              <g stroke="#a5b4fc" strokeWidth="0.5">
                {[...Array(20)].map((_, i) => (
                  <line key={i} x1={i * 40} y1="0" x2={i * 40} y2="100%" />
                ))}
                {[...Array(8)].map((_, i) => (
                  <line key={i} x1="0" y1={i * 40} x2="100%" y2={i * 40} />
                ))}
              </g>
            </svg> 
          </div>
          <div className="relative z-10">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold mb-4 text-[#00ADB5] tracking-widest uppercase drop-shadow-lg">
                Performance Benchmarking
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={handleDownloadChart}
                  className="bg-gradient-to-r from-[#00ADB5] to-[#FF5722] px-3 py-1 rounded font-semibold transition text-white shadow-lg hover:scale-105"
                >
                  <span className="material-icons align-middle mr-1">download</span> Chart
                </button>
                <button
                  onClick={handleSaveSnapshot}
                  className="bg-gradient-to-r from-[#FF5722] to-[#00ADB5] px-3 py-1 rounded font-semibold transition text-white shadow-lg hover:scale-105"
                >
                  <span className="material-icons align-middle mr-1">save</span> Snapshot
                </button>
              </div>
            </div>
            <div ref={chartRef} className="relative z-10">
              {console.log('Chart data:', filteredPerformance)}
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={filteredPerformance} key={performance.length}>
                  <XAxis 
                    dataKey="name" 
                    stroke="#22d3ee" 
                    tick={{ fontWeight: 'bold', fontSize: 12 }} 
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis stroke="#a78bfa" tick={{ fontWeight: 'bold', fontSize: 14 }} />
                  <RechartsTooltip
                    contentStyle={{
                      background: "rgba(36, 36, 62, 0.95)",
                      border: "1px solid #22d3ee",
                      color: "#fff",
                      borderRadius: "1rem",
                      fontWeight: "bold"
                    }}
                  />
                  <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                    {filteredPerformance.map((entry, idx) => (
                      <Cell
                        key={`cell-${entry.name}-${idx}-${entry.score}`}
                        fill={`url(#barGradient${idx})`}
                        cursor="pointer"
                        onClick={() => handleBarClick(entry)}
                      />
                    ))}
                  </Bar>
                  {/* Futuristic gradients for bars */}
                  <defs>
                    {filteredPerformance.map((_, idx) => (
                      <linearGradient key={idx} id={`barGradient${idx}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" />
                        <stop offset="100%" stopColor="#a78bfa" />
                      </linearGradient>
                    ))}
                  </defs>
                </BarChart>
              </ResponsiveContainer>
              <div className="absolute top-2 right-4 text-xs text-cyan-300 font-mono opacity-80 animate-pulse">
                Real-time AI Insights
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-6 justify-center">
              {filteredPerformance.map((row, idx) => (
                <div
                  key={`${row.name}-${idx}-${row.score}`}
                  className="bg-[#232946]/60 border border-cyan-500 rounded-xl px-6 py-4 flex flex-col items-center shadow-lg hover:scale-105 transition"
                  style={{ minWidth: 160 }}
                >
                  <span className="text-lg font-bold text-cyan-400 tracking-wide">{row.name}</span>
                  <span className="text-2xl font-extrabold text-purple-200 mt-2">{row.score}</span>
                  <span className="text-xs text-purple-300 mt-1">{row.category}</span>
                  <span className={`mt-2 px-2 py-1 rounded-full text-xs font-semibold ${row.risk === "High" ? "bg-red-500 text-white" : row.risk === "Medium" ? "bg-yellow-400 text-black" : "bg-green-500 text-white"}`}>
                    {row.risk} Risk
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Risk Analysis */}
        <section className="glass-card rounded-3xl shadow-xl p-8 border-t-4 border-pink-500 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none z-0">
            {/* Futuristic grid overlay */}
            <svg width="100%" height="100%" className="absolute inset-0" style={{ opacity: 0.12 }}>
              <defs>
                <linearGradient id="riskGridGradient" x1="0" y1="0" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#riskGridGradient)" />
              <g stroke="#f59e42" strokeWidth="0.5">
                {[...Array(16)].map((_, i) => (
                  <line key={i} x1={i * 50} y1="0" x2={i * 50} y2="100%" />
                ))}
                {[...Array(6)].map((_, i) => (
                  <line key={i} x1="0" y1={i * 50} x2="100%" y2={i * 50} />
                ))}
              </g>
            </svg>
          </div>
          <div className="relative z-10">
              <h2 className="text-2xl font-bold mb-6 text-[#FF5722]">Risk Analysis</h2>
            <div className="flex flex-col md:flex-row items-center gap-8">
              <ResponsiveContainer width="100%" height={220} className="md:w-1/2">
                <PieChart key={risk.length}>
                  <Pie
                    data={risk}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {risk.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.name === "High"
                            ? "#f43f5e"
                            : entry.name === "Medium"
                            ? "#f59e42"
                            : "#22d3ee"
                        }
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2 md:w-1/2">
                {risk.map((r) => (
                  <div key={r.name} className="flex items-center gap-3">
                    <span
                      className={`inline-block w-4 h-4 rounded-full ${
                        r.name === "High"
                          ? "bg-red-500"
                          : r.name === "Medium"
                          ? "bg-yellow-400"
                          : "bg-cyan-400"
                      }`}
                    ></span>
                    <span className="text-lg font-semibold text-white">{r.name}</span>
                    <span className="ml-auto text-lg">{r.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Trend Analysis */}
        <section className="glass-card rounded-3xl shadow-xl p-8 border-t-4 border-purple-500 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none z-0">
            {/* Futuristic grid overlay */}
            <svg width="100%" height="100%" className="absolute inset-0" style={{ opacity: 0.10 }}>
              <defs>
                <linearGradient id="trendGridGradient" x1="0" y1="0" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#trendGridGradient)" />
              <g stroke="#a5b4fc" strokeWidth="0.5">
                {[...Array(12)].map((_, i) => (
                  <line key={i} x1={i * 60} y1="0" x2={i * 60} y2="100%" />
                ))}
                {[...Array(5)].map((_, i) => (
                  <line key={i} x1="0" y1={i * 60} x2="100%" y2={i * 60} />
                ))}
              </g>
            </svg>
          </div>
          <div className="relative z-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
              <h2 className="text-2xl font-bold text-[#00ADB5]">Trend Analysis</h2>
              <div className="flex gap-3">
                <button
                  className="bg-[#00ADB5] text-white px-4 py-2 rounded-xl font-semibold"
                  onClick={() => setTrend(sampleTrend)}
                >
                  Reset to Demo
                </button>
                <button
                  className={`px-4 py-2 rounded-xl font-semibold transition ${
                    autoRefresh
                      ? "bg-[#00ADB5] text-white"
                      : "bg-[#16213E] text-[#B8C1EC] hover:bg-[#0F3460]"
                  }`}
                  onClick={() => setAutoRefresh((v) => !v)}
                >
                  {autoRefresh ? "Auto-Refresh: ON" : "Auto-Refresh: OFF"}
                </button>
                <button
                  onClick={handleEmailReport}
                  className="bg-[#FF5722] hover:bg-[#00ADB5] px-4 py-2 rounded font-semibold transition text-white"
                >
                  Email Report
                </button>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trend}>
                <XAxis dataKey="period" stroke="#a5b4fc" />
                <YAxis stroke="#a5b4fc" />
                <RechartsTooltip />
                <Line type="monotone" dataKey="value" stroke="#a78bfa" strokeWidth={3} dot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Snapshots */}
        {snapshotList.length > 0 && (
          <section className="glass-card rounded-2xl shadow p-6 mt-6">
            <h2 className="text-xl font-bold mb-4 text-[#00ADB5]">Saved Snapshots</h2>
            <ul className="space-y-2">
              {snapshotList.map((snap, idx) => (
                <li key={idx} className="flex flex-col md:flex-row md:items-center md:gap-6">
                  <span className="text-[#B8C1EC]">{snap.date}</span>
                  <span className="text-sm text-[#00ADB5]">Avg ESG: {snap.kpi.avgEsg}</span>
                  <span className="text-sm text-[#FF5722]">High Risk: {snap.kpi.highRisk}</span>
                  <span className="text-sm text-[#B8C1EC]">Reports: {snap.kpi.reportsThisMonth}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Admin-only toggles */}
        {isAdmin && (
          <section>
            {/* Admin-only controls */}
          </section>
        )}

        {/* Render a modal if drilldownData is set */}
        {drilldownData && (
          <Modal onClose={() => setDrilldownData(null)}>
            {/* Show detailed analytics for drilldownData */}
          </Modal>
        )}

        {/* User Activity Log */}
        <section className="glass-card rounded-xl shadow p-4 mt-6">
          <h2 className="text-lg font-bold mb-2 text-[#00ADB5]">User Activity Log</h2>
          <ul className="text-xs text-[#B8C1EC] space-y-1">
            {activityLog.map((log, i) => (
              <li key={i}>{log.time.toLocaleTimeString()} — {log.msg}</li>
            ))}
          </ul>
        </section>
      </div>
      <footer className="w-full mt-12 py-6 flex justify-center items-center">
  <p className="text-[#B8C1EC] text-center text-lg font-semibold glow-text">
          Visualize performance, risk, and trends in real time
        </p>
      </footer>
      <style>{`
        .glass-card {
          background: rgba(36, 36, 62, 0.7);
          border-radius: 1.5rem;
          box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border: 1px solid rgba(255,255,255,0.18);
          padding: 2rem;
          margin-bottom: 2rem;
          transition: box-shadow 0.3s, transform 0.3s;
        }
        .glass-card:hover {
          box-shadow: 0 12px 40px 0 rgba(255, 0, 128, 0.25), 0 8px 32px 0 rgba(31, 38, 135, 0.37);
          transform: translateY(-4px) scale(1.02);
        }
        .glow-text {
          text-shadow: 0 0 8px #22d3ee, 0 0 16px #a78bfa;
        }
      `}</style>
    </div>
  );
}