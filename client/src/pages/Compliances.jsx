  import React, { useState, useRef, useEffect } from "react";
import BackButton from "../components/BackButton";
import axios from "axios";
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const USER_ROLE = "officer"; // Change to "auditor" to test view-only

const STATUS_COLORS = {
  "Pending": "bg-yellow-100 text-yellow-800",
  "Under Review": "bg-blue-100 text-blue-800",
  "Approved": "bg-green-100 text-green-800",
  "Rejected": "bg-red-100 text-red-800",
};

const FILE_TYPES = [
  { label: "PDF", accept: ".pdf" },
  { label: "Excel", accept: ".xlsx,.xls" },
  { label: "Word", accept: ".doc,.docx" },
  { label: "ZIP", accept: ".zip" },
];

const REG_TYPES = ["SEBI", "BRSR", "ISO", "GRI"];
const DEPARTMENTS = ["HR", "Legal", "Sustainability", "Finance"];


export default function Compliances() {
  // Use BackButton component for history-based fallback navigation
  const API_BASE = process.env.REACT_APP_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000' : '');
  const api = axios.create({ baseURL: API_BASE });
  const [docs, setDocs] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [filters, setFilters] = useState({ type: "", status: "", date: "", department: "", owner: "" });
  const [search, setSearch] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedDate, setSelectedDate] = useState("");
  const fileInput = useRef();
  const [showViewer, setShowViewer] = useState(false);
  const [viewerUrl, setViewerUrl] = useState('');
  const [viewerType, setViewerType] = useState('');
  const [viewerName, setViewerName] = useState('');
  const [viewerInfo, setViewerInfo] = useState('');

  // helper to normalize various date/time shapes to YYYY-MM-DD
  const normalizeDate = (val) => {
    if (!val) return "";
    // If it's already YYYY-MM or YYYY-MM-DD, try to extract the date
    if (typeof val === 'string') {
      const m = val.match(/(\d{4}-\d{2}-\d{2})/);
      if (m) return m[1];
      // if it's YYYY-MM, return first day
      const m2 = val.match(/(\d{4}-\d{2})/);
      if (m2) return `${m2[1]}-01`;
    }
    const d = new Date(val);
    if (!isNaN(d)) return d.toISOString().slice(0, 10);
    return "";
  };

  // Demo compliance data (works without backend)
  const demoCompliances = [
    {
      id: 1,
      name: 'SEBI Annual Report 2024',
      type: 'SEBI',
      department: 'Legal',
      owner: 'John Doe',
      status: 'Approved',
      reviewer: 'Jane Smith',
      submitted: '2024-01-15',
      deadline: '2024-02-01',
      remarks: 'Approved with minor revisions',
      attachments: ['sebi_report_2024.pdf'],
      history: []
    },
    {
      id: 2,
      name: 'BRSR Sustainability Report',
      type: 'BRSR',
      department: 'Sustainability',
      owner: 'Alice Johnson',
      status: 'Under Review',
      reviewer: 'Bob Wilson',
      submitted: '2024-01-20',
      deadline: '2024-02-15',
      remarks: 'Pending final review',
      attachments: ['brsr_report.pdf'],
      history: []
    },
    {
      id: 3,
      name: 'ISO 14001 Certification',
      type: 'ISO',
      department: 'HR',
      owner: 'Mike Brown',
      status: 'Pending',
      reviewer: '',
      submitted: '2024-01-25',
      deadline: '2024-03-01',
      remarks: 'Awaiting initial review',
      attachments: ['iso_cert.pdf'],
      history: []
    }
  ];

  const fetchDocs = async () => {
    try {
      const res = await api.get("/api/compliances");
      const normalized = (res.data || []).map(d => ({
        id: d.id,
        name: d.name || d.filename || 'Untitled',
        type: d.type || d.regulation || 'Unknown',
        department: d.department || 'Sustainability',
        owner: d.owner || d.uploader || 'Unknown',
        status: d.status || 'Pending',
        reviewer: d.reviewer || '',
        submitted: normalizeDate(d.submitted || d.created_at || d.timestamp) || '',
        deadline: normalizeDate(d.due_date || d.deadline) || '',
        remarks: d.notes || d.remarks || '',
        attachments: d.attachments || (d.filename ? [d.filename] : []) || [],
        history: d.history || []
      }));
      setDocs(normalized);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to fetch compliance docs, using demo data", err);
      setDocs(demoCompliances);
      setLastUpdated(new Date().toISOString());
    }
  };
  const fetchReminders = async () => {
    try {
      const res = await api.get("/api/reminders");
      const normalized = (res.data || []).map(r => ({
        id: r.id,
        task: r.task || r.title || r.message || '',
        due: normalizeDate(r.due || r.date || r.timestamp || r.time || r.created_at),
        type: r.type || 'Reminder',
        done: Boolean(r.done),
      }));
      setReminders(normalized);
    } catch (err) {
      console.error("Failed to fetch reminders, using demo data", err);
      setReminders([
        { id: 1, task: 'Submit SEBI compliance report', due: '2024-02-01', type: 'Compliance', done: false },
        { id: 2, task: 'Review BRSR documentation', due: '2024-02-15', type: 'Review', done: false }
      ]);
    }
  };
  const fetchNotifications = async () => {
    try {
      const res = await api.get("/api/notifications");
      const normalized = (res.data || []).map(n => ({
        id: n.id,
        type: n.type || 'notification',
        message: n.message || n.title || '',
        time: normalizeDate(n.time || n.timestamp || n.date || n.created_at),
        read: Boolean(n.read),
      }));
      setNotifications(normalized);
    } catch (err) {
      console.error("Failed to fetch notifications, using demo data", err);
      setNotifications([
        { id: 1, type: 'compliance', message: 'SEBI report approved', time: '2024-01-15', read: false },
        { id: 2, type: 'reminder', message: 'BRSR deadline approaching', time: '2024-01-20', read: false }
      ]);
    }
  };

  useEffect(() => {
    // Load demo data on mount
    fetchDocs();
    fetchReminders();
    fetchNotifications();
  }, []);

  // Export helpers
  const mapForExport = (rows) => rows.map(r => ({
    id: r.id,
    name: r.name,
    type: r.type,
    department: r.department,
    owner: r.owner,
    status: r.status,
    reviewer: r.reviewer,
    submitted: r.submitted,
    deadline: r.deadline,
    remarks: r.remarks,
    attachments: (r.attachments || []).join('; ')
  }));

  const exportCSV = (rows) => {
    try {
      const data = mapForExport(rows);
      const csv = Papa.unparse(data);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compliances_${new Date().toISOString().slice(0,10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('CSV export failed', err);
    }
  };

  const exportXLSX = (rows) => {
    try {
      const data = mapForExport(rows);
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Compliances');
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compliances_${new Date().toISOString().slice(0,10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('XLSX export failed', err);
    }
  };

  const exportPDF = (rows) => {
    try {
      const data = mapForExport(rows);
      const doc = new jsPDF({ orientation: 'landscape' });
      const columns = [
        { header: 'ID', dataKey: 'id' },
        { header: 'Name', dataKey: 'name' },
        { header: 'Type', dataKey: 'type' },
        { header: 'Department', dataKey: 'department' },
        { header: 'Owner', dataKey: 'owner' },
        { header: 'Status', dataKey: 'status' },
        { header: 'Submitted', dataKey: 'submitted' },
        { header: 'Deadline', dataKey: 'deadline' },
        { header: 'Attachments', dataKey: 'attachments' }
      ];
  // use the exported autoTable function (works reliably with module bundlers)
  autoTable(doc, { columns, body: data, styles: { fontSize: 8 } });
      doc.save(`compliances_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch (err) {
      console.error('PDF export failed', err);
    }
  };

  // Compliance Score Calculation
  const complianceScore = docs.length > 0 ? Math.round(
    (docs.filter(d => d.status === "Approved").length / docs.length) * 100
  ) : 0;
  const scoreColor =
    complianceScore > 80
      ? "bg-green-100 text-green-800"
      : complianceScore >= 50
      ? "bg-yellow-100 text-yellow-800"
      : "bg-red-100 text-red-800";
  const handleFileUpload = async (eOrFiles) => {
    if (USER_ROLE !== "officer") return;
    // Support being called with an event (input onchange) or with an array of File objects
    let files = [];
    if (!eOrFiles) return;
    if (eOrFiles.target && eOrFiles.target.files) files = Array.from(eOrFiles.target.files);
    else if (Array.isArray(eOrFiles)) files = eOrFiles;
    else if (eOrFiles instanceof FileList) files = Array.from(eOrFiles);
    setUploadError("");
    if (!files.length) return;
    // Validate all files
    for (const file of files) {
      const validTypes = FILE_TYPES.flatMap(f => f.accept.split(","));
      if (!validTypes.some(type => file.name.toLowerCase().endsWith(type.replace(".", "").toLowerCase()))) {
        setUploadError("Invalid file type.");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setUploadError("File too large (max 10MB).");
        return;
      }
    }
    setUploading(true);
    setProgress(0);
    
    // Demo upload simulation (works without backend)
    try {
      console.debug('Starting demo upload for files:', files.map(f => f.name));
      
      // Simulate upload progress
      for (let i = 0; i <= 100; i += 10) {
        setProgress(i);
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      setProgress(100);
      setUploading(false);

      const now = new Date().toISOString().slice(0,10);
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const deadline = nextMonth.toISOString().slice(0,10);
      
      const newDocs = files.map((file) => {
        const getComplianceType = (filename) => {
          const name = filename.toLowerCase();
          if (name.includes('sebi')) return 'SEBI';
          if (name.includes('brsr') || name.includes('sustainability')) return 'BRSR';
          if (name.includes('iso')) return 'ISO';
          if (name.includes('gri')) return 'GRI';
          return file.name.split('.').pop().toUpperCase();
        };
        
        const getDepartment = (filename) => {
          const name = filename.toLowerCase();
          if (name.includes('legal') || name.includes('sebi')) return 'Legal';
          if (name.includes('hr') || name.includes('iso')) return 'HR';
          if (name.includes('finance')) return 'Finance';
          return 'Sustainability';
        };
        
        return {
          id: `demo-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
          name: file.name,
          type: getComplianceType(file.name),
          department: getDepartment(file.name),
          owner: localStorage.getItem('username') || 'You',
          status: 'Pending',
          reviewer: '',
          submitted: now,
          deadline: deadline,
          remarks: 'Uploaded via demo mode',
          attachments: [file.name],
          history: [ { time: now, action: 'Uploaded', user: localStorage.getItem('username') || 'You' } ]
        };
      });

      // Add uploaded documents to the list (demo mode)
      setDocs(prev => [...newDocs, ...prev]);

      // clear selected files and reset input
      setSelectedFiles([]);
      if (fileInput && fileInput.current) fileInput.current.value = null;
      
      // Trigger update event for dashboard
      try {
        window.dispatchEvent(new CustomEvent('compliances:updated', { detail: { count: newDocs.length } }));
      } catch (e) {
        console.warn('Failed to trigger compliances:updated event', e);
      }
      
      // Show success message
      alert(`Successfully uploaded ${files.length} file(s) in demo mode!`);
    } catch (err) {
      console.error('Demo upload error:', err);
      setUploadError('Demo upload failed. Please try again.');
    } finally {
      // Ensure uploading flag is reset in all cases
      setUploading(false);
    }
  };

  // View/download/edit/delete handlers
  const viewDocument = async (doc) => {
    // If attachments exist, show first attachment in an in-page viewer (PDF embedded)
    if (doc.attachments && doc.attachments.length > 0) {
      const filename = doc.attachments[0];
      // Prefer server absolute URL when running from dev server to avoid hitting CRA dev server
      const url = API_BASE ? `${API_BASE}/files/${encodeURIComponent(filename)}` : `/files/${encodeURIComponent(filename)}`;
      const extMatch = filename.match(/\.([0-9a-zA-Z]+)(?:\?.*)?$/);
      const ext = extMatch ? extMatch[1].toLowerCase() : '';
      setViewerUrl(url);
      // If filename lacks an extension, attempt to HEAD the file to detect content-type (use api which has baseURL)
      if (!ext) {
        try {
          // use the absolute URL when available to avoid CRA proxy issues
          const headUrl = API_BASE ? `${API_BASE}/files/${encodeURIComponent(filename)}` : `/files/${encodeURIComponent(filename)}`;
          const headRes = await axios.head(headUrl);
          const ct = (headRes && headRes.headers && (headRes.headers['content-type'] || headRes.headers['Content-Type'])) || '';
          if (ct.includes('pdf')) setViewerType('pdf');
          else setViewerType('other');
        } catch (e) {
          // ignore — fallback to extension-based or 'other'
          setViewerType('other');
        }
      } else {
        setViewerType(ext);
      }
      setViewerName(filename);
      setShowViewer(true);
      return;
    }
    // If this is a temporary (optimistic) doc created client-side (eg id starts with tmp-),
    // don't call the backend (it won't exist yet) — show local details in the viewer instead.
    if (typeof doc.id === 'string' && doc.id.startsWith && doc.id.startsWith('tmp-')) {
      const info = `Name: ${doc.name || '—'}\nStatus: ${doc.status || '—'}\nDue: ${doc.deadline || '—'}\nNotes: ${doc.remarks || ''}`;
      setViewerInfo(info);
      setViewerType('info');
      setViewerName(doc.name || 'Document details');
      setShowViewer(true);
      return;
    }

    // otherwise fetch the full compliance entry from the server and show details
    try {
  const { data } = await api.get(`/api/compliances/${doc.id}`);
      const info = `Name: ${data.name || '—'}\nStatus: ${data.status || '—'}\nDue: ${data.due_date || '—'}\nNotes: ${data.notes || ''}`;
      setViewerInfo(info);
      setViewerType('info');
      setViewerName(data.name || `Compliance ${doc.id}`);
      setShowViewer(true);
    } catch (err) {
      // Log full Axios error for debugging (response, status, url)
      console.error('View failed', err, err && err.response ? err.response.data : null);
      const status = err && err.response && err.response.status ? err.response.status : null;
      const url = err && err.config && err.config.url ? err.config.url : '';
      const msg = status ? `Failed to load document details (HTTP ${status})` : `Failed to load document details: ${err && err.message ? err.message : 'unknown error'}`;
      window.alert(`${msg}\nRequest: ${url}`);
    }
  };

  const downloadDocument = (doc) => {
    if (doc.attachments && doc.attachments.length > 0) {
      const filename = doc.attachments[0];
      const url = API_BASE ? `${API_BASE}/files/${encodeURIComponent(filename)}` : `/files/${encodeURIComponent(filename)}`;
      // Create link and click
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
  window.alert('No attachment to download');
  };

  const editDocument = async (doc) => {
    // For simplicity, prompt for a new status; a proper UI would be better
    const newStatus = window.prompt('Enter new status for this document (Pending, Under Review, Approved, Rejected):', doc.status || 'Pending');
    if (!newStatus) return;
    
    // Demo mode - update locally
    setDocs(prev => prev.map(d => 
      d.id === doc.id 
        ? { ...d, status: newStatus, history: [...(d.history || []), { time: new Date().toISOString().slice(0,10), action: `Status changed to ${newStatus}`, user: localStorage.getItem('username') || 'You' }] }
        : d
    ));
    
    alert(`Status updated to ${newStatus} in demo mode!`);
  };

  const deleteDocument = async (doc) => {
    if (!window.confirm('Delete this document? This cannot be undone.')) return;
    
    // Demo mode - remove locally
    setDocs(prev => prev.filter(d => d.id !== doc.id));
    alert('Document deleted in demo mode!');
  };

  // Filtered docs
  const filteredDocs = docs.filter(doc =>
    (!filters.type || doc.type === filters.type) &&
    (!filters.status || doc.status === filters.status) &&
    (!filters.date || (doc.submitted && doc.submitted.startsWith(filters.date))) &&
    (!filters.department || doc.department === filters.department) &&
    (!filters.owner || doc.owner === filters.owner) &&
    (!search || doc.name.toLowerCase().includes(search.toLowerCase()))
  );

  // Dashboard widgets
  const totalSubmissions = docs.length;
  const pendingReviewsCount = docs.filter(d => d.status === "Pending" || d.status === "Under Review").length;
  const pendingReviewsPercent = totalSubmissions ? Math.round((pendingReviewsCount / totalSubmissions) * 100) : 0;
  // Upcoming deadlines: count calendar events (deadlines, reminders, notifications)
  // within the next 30 days from today. This makes the card reflect calendar data
  // rather than only documents stored in `docs`.
  const todayDate = new Date();
  const ms30 = 30 * 24 * 60 * 60 * 1000; // 30 days
  const windowEnd = new Date(todayDate.getTime() + ms30);
  const upcomingDocs = docs.filter(d => {
    if (!d.deadline) return false;
    const dt = new Date(d.deadline);
    return !isNaN(dt) && dt >= todayDate && dt <= windowEnd;
  });
  const upcomingReminders = reminders.filter(r => {
    if (!r.due) return false;
    const dt = new Date(r.due);
    return !isNaN(dt) && dt >= todayDate && dt <= windowEnd;
  });
  const upcomingNotifications = notifications.filter(n => {
    if (!n.time) return false;
    const dt = new Date(n.time);
    return !isNaN(dt) && dt >= todayDate && dt <= windowEnd;
  });
  const upcomingDeadlines = upcomingDocs.length + upcomingReminders.length + upcomingNotifications.length;

  // Calendar days (simple month grid)
  const daysInMonth = new Date(Number(calendarMonth.split("-")[0]), Number(calendarMonth.split("-")[1]), 0).getDate();
  const calendarDocs = docs.filter(d => d.deadline && d.deadline.startsWith(calendarMonth));
  const calendarReminders = reminders.filter(r => r.due && r.due.startsWith(calendarMonth));
  // For notifications, assume notifications with a 'time' field in YYYY-MM-DD format
  const calendarNotifications = notifications.filter(n => n.time && n.time.startsWith(calendarMonth));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1A1A2E] via-[#16213E] to-[#0F3460] p-0 md:p-8 text-white">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 w-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-extrabold text-[#00ADB5] mb-2">Compliance Management</h1>
            <BackButton className="bg-[#16213E] border border-[#00ADB5] text-[#00ADB5] px-3 py-1 rounded hover:bg-[#0f2a3a] ml-4">← Back</BackButton>
            <div className="text-sm text-[#B8C1EC] ml-4 hidden md:block">
              Last updated: {lastUpdated ? new Date(lastUpdated).toLocaleString() : '—'}
            </div>
          </div>
        </header>

        {/* Dashboard Widgets */}
  <section className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="glass-card flex flex-col items-center">
            <span className="text-3xl font-bold text-[#00ADB5]">{totalSubmissions}</span>
            <span className="text-sm text-[#B8C1EC] mt-2">Total Submissions</span>
          </div>
          <div className="glass-card flex flex-col items-center">
            <span className="text-3xl font-bold text-[#FF5722]">{pendingReviewsPercent}%</span>
            <span className="text-sm text-[#B8C1EC] mt-2">Pending Reviews ({pendingReviewsCount})</span>
          </div>
          <div className={`glass-card flex flex-col items-center ${scoreColor}`}>
            <span className="text-3xl font-bold text-[#00ADB5]">{complianceScore}%</span>
            <span className="text-sm mt-2 text-[#B8C1EC]">Compliance Score</span>
          </div>
          <div className="glass-card flex flex-col items-center">
            <span className="text-3xl font-bold text-[#FF5722]">{upcomingDeadlines}</span>
            <span className="text-sm text-[#B8C1EC] mt-2">Upcoming Deadlines</span>
          </div>
        </section>

        {/* Compliance Calendar */}
        <section className="glass-card mb-8">
          <h2 className="text-lg font-bold mb-4 text-[#00ADB5]">Compliance Calendar</h2>
          <input
            type="month"
            value={calendarMonth}
            onChange={e => {
              setCalendarMonth(e.target.value);
              setSelectedDate("");
            }}
            className="mb-4 border rounded px-2 py-1 bg-[#16213E]/60 text-white border-[#00ADB5]"
          />
          <div className="grid grid-cols-7 gap-2 text-center text-xs">
            {[...Array(daysInMonth)].map((_, i) => {
              const day = String(i + 1).padStart(2, "0");
              const dateStr = `${calendarMonth}-${day}`;
              const docsForDay = calendarDocs.filter(d => d.deadline === dateStr);
              const remindersForDay = calendarReminders.filter(r => r.due === dateStr);
              const notificationsForDay = calendarNotifications.filter(n => n.time === dateStr);
              const isToday = dateStr === today;
              const isOverdue = docsForDay.some(d => new Date(d.deadline) < new Date(today));
              const hasEvents = docsForDay.length + remindersForDay.length + notificationsForDay.length > 0;
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`h-16 w-full flex flex-col justify-start items-center rounded border focus:outline-none
                    ${isToday ? "border-[#00ADB5]" : ""}
                    ${!hasEvents ? "bg-[#16213E]/40 border-[#B8C1EC] text-[#B8C1EC]" : isOverdue ? "bg-[#FF5722]/20 border-[#FF5722] text-[#FF5722]" : "bg-[#00ADB5]/20 border-[#00ADB5] text-[#00ADB5]"}
                    ${selectedDate === dateStr ? "ring-2 ring-[#00ADB5]" : ""}
                  `}
                >
                  <span className="font-bold">{i + 1}</span>
                  {docsForDay.length > 0 && (
                    <span className="text-[10px] mt-1 font-semibold">
                      {docsForDay.length} deadline{docsForDay.length > 1 ? "s" : ""}
                    </span>
                  )}
                  {remindersForDay.length > 0 && (
                    <span className="text-[10px] mt-1 font-semibold text-yellow-400">
                      {remindersForDay.length} reminder{remindersForDay.length > 1 ? "s" : ""}
                    </span>
                  )}
                  {notificationsForDay.length > 0 && (
                    <span className="text-[10px] mt-1 font-semibold text-pink-400">
                      {notificationsForDay.length} notification{notificationsForDay.length > 1 ? "s" : ""}
                    </span>
                  )}
                  {isOverdue && <span className="text-xs text-pink-400 font-bold">Overdue</span>}
                  {isToday && <span className="text-xs text-pink-400 font-bold">Today</span>}
                </button>
              );
            })}
          </div>
          {selectedDate && (
            <div className="mt-4">
              <h3 className="text-md font-semibold mb-2 text-[#00ADB5]">
                Events for {selectedDate}:
              </h3>
              {calendarDocs.filter(d => d.deadline === selectedDate).length === 0 &&
               calendarReminders.filter(r => r.due === selectedDate).length === 0 &&
               calendarNotifications.filter(n => n.time === selectedDate).length === 0 ? (
                <div className="text-[#B8C1EC] text-sm">No events.</div>
              ) : (
                <ul className="space-y-1">
                  {/* Compliance Deadlines */}
                  {calendarDocs
                    .filter(d => d.deadline === selectedDate)
                    .map(d => (
                      <li key={"doc-"+d.id} className="flex items-center gap-2">
                        <span className="font-semibold text-[#00ADB5]">{d.name}</span>
                        <span className="text-xs bg-[#16213E]/60 rounded px-2 py-0.5 text-[#B8C1EC]">{d.type}</span>
                        <span className="text-xs text-[#B8C1EC]">Owner: {d.owner}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLORS[d.status] || "bg-[#16213E]/40 text-[#B8C1EC]"}`}>{d.status}</span>
                        {new Date(d.deadline) < new Date(today) && (
                          <span className="text-xs text-[#FF5722] font-bold">Overdue</span>
                        )}
                      </li>
                    ))}
                  {/* Reminders */}
                  {calendarReminders
                    .filter(r => r.due === selectedDate)
                    .map(r => (
                      <li key={"rem-"+r.id} className="flex items-center gap-2">
                        <span className="font-semibold text-yellow-400">⏰ {r.task}</span>
                        <span className="text-xs bg-yellow-500/20 rounded px-2 py-0.5 text-yellow-700">{r.type}</span>
                        <span className="text-xs text-yellow-300">Status: {r.done ? "Completed" : "Pending"}</span>
                      </li>
                    ))}
                  {/* Notifications */}
                  {calendarNotifications
                    .filter(n => n.time === selectedDate)
                    .map(n => (
                      <li key={"not-"+n.id} className="flex items-center gap-2">
                        <span className="font-semibold text-pink-400">🔔 {n.message}</span>
                        <span className="text-xs text-pink-300">Type: {n.type}</span>
                        <span className="text-xs text-purple-300">{n.read ? "Read" : "Unread"}</span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Upload Section */}
        <section className="glass-card mb-8">
          <h2 className="text-lg font-bold mb-4 text-[#00ADB5]">Upload Document</h2>
          <input
            ref={fileInput}
            type="file"
            accept={FILE_TYPES.map(f => f.accept).join(",")}
            className="mb-2 bg-[#16213E]/60 text-white border-[#00ADB5]"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              setSelectedFiles(files);
            }}
            disabled={uploading || USER_ROLE !== "officer"}
            multiple
          />
          {/* Show chosen file names and explicit Upload button */}
          {selectedFiles && selectedFiles.length > 0 && (
            <div className="mb-2 text-sm text-[#B8C1EC]">
              <div className="mb-1">Selected files:</div>
              <ul className="list-disc pl-5">
                {selectedFiles.map((f, idx) => (
                  <li key={idx}>{f.name} ({Math.round(f.size/1024)} KB)</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex gap-2 items-center mb-2">
            <button
              type="button"
              onClick={() => handleFileUpload(selectedFiles)}
              disabled={uploading || USER_ROLE !== "officer" || selectedFiles.length === 0}
              className="bg-[#00ADB5] text-black px-4 py-2 rounded font-semibold disabled:opacity-50"
            >
              {uploading ? `Uploading ${progress}%` : 'Upload'}
            </button>
            <button
              type="button"
              onClick={() => { setSelectedFiles([]); if (fileInput && fileInput.current) fileInput.current.value = null; }}
              className="border border-[#B8C1EC] px-3 py-2 rounded text-sm"
            >
              Clear
            </button>
          </div>
          {uploadError && <div className="text-[#FF5722] mb-2">{uploadError}</div>}
          {uploading && (
            <div className="w-full bg-[#B8C1EC] rounded h-3 mb-2">
              <div
                className="bg-[#00ADB5] h-3 rounded"
                style={{ width: `${progress}%`, transition: "width 0.3s" }}
              />
            </div>
          )}
          <div className="text-xs text-[#B8C1EC]">
            Allowed: PDF, Excel, Word, ZIP. Max size: 10MB. {USER_ROLE !== "officer" && <span className="text-[#FF5722]">View only</span>}
          </div>
        </section>

        {/* Filters/Search */}
        <section className="flex flex-col md:flex-row gap-4 items-center mb-6">
          <input
            type="text"
            placeholder="Smart search by file name..."
            className="rounded px-3 py-2 border border-[#00ADB5] bg-[#16213E]/60 text-white"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="rounded px-3 py-2 border border-[#00ADB5] bg-[#16213E]/60 text-white"
            value={filters.type}
            onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}
          >
            <option value="">All Regulations</option>
            {REG_TYPES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            className="rounded px-3 py-2 border border-[#00ADB5] bg-[#16213E]/60 text-white"
            value={filters.status}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
          <select
            className="rounded px-3 py-2 border border-[#00ADB5] bg-[#16213E]/60 text-white"
            value={filters.department}
            onChange={e => setFilters(f => ({ ...f, department: e.target.value }))}
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <input
            type="date"
            className="rounded px-3 py-2 border border-[#00ADB5] bg-[#16213E]/60 text-white"
            value={filters.date}
            onChange={e => setFilters(f => ({ ...f, date: e.target.value }))}
          />
        </section>

        {/* Document List */}
        <section className="glass-card">
          <h2 className="text-lg font-bold mb-4 text-[#00ADB5]">Submitted Documents</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-[#16213E]/40 text-[#00ADB5]">
                  <th className="p-2 text-left">File Name</th>
                  <th className="p-2 text-left">Type</th>
                  <th className="p-2 text-left">Department</th>
                  <th className="p-2 text-left">Owner</th>
                  <th className="p-2 text-left">Status</th>
                  <th className="p-2 text-left">Reviewer</th>
                  <th className="p-2 text-left">Submitted</th>
                  <th className="p-2 text-left">Deadline</th>
                  <th className="p-2 text-left">Remarks</th>
                  <th className="p-2 text-left">Attachments</th>
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.map(doc => (
                  <tr key={doc.id} className="border-b last:border-b-0">
                    <td className="p-2 text-[#B8C1EC]">{doc.name}</td>
                    <td className="p-2 text-[#B8C1EC]">{doc.type}</td>
                    <td className="p-2 text-[#B8C1EC]">{doc.department}</td>
                    <td className="p-2 text-[#B8C1EC]">{doc.owner}</td>
                    <td className="p-2">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${STATUS_COLORS[doc.status] || "bg-[#16213E]/40 text-[#B8C1EC]"}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="p-2 text-[#B8C1EC]">{doc.reviewer || <span className="text-[#B8C1EC]">—</span>}</td>
                    <td className="p-2 text-[#B8C1EC]">{doc.submitted}</td>
                    <td className="p-2 text-[#B8C1EC]">{doc.deadline || <span className="text-[#B8C1EC]">—</span>}</td>
                    <td className="p-2 text-[#B8C1EC]">{doc.remarks || <span className="text-[#B8C1EC]">—</span>}</td>
                    <td className="p-2">
                      {doc.attachments.map((a, i) => (
                        <span key={i} className="inline-block bg-[#16213E]/40 rounded px-2 py-1 text-xs text-[#B8C1EC] mr-1">{a}</span>
                      ))}
                    </td>
                    <td className="p-2 flex gap-2">
                      <button onClick={() => viewDocument(doc)} className="text-[#00ADB5] hover:underline">View</button>
                      <button onClick={() => downloadDocument(doc)} className="text-[#FF5722] hover:underline">Download</button>
                      {USER_ROLE === "officer" && (
                        <>
                          <button onClick={() => editDocument(doc)} className="text-[#B8C1EC] hover:underline">Edit</button>
                          <button onClick={() => deleteDocument(doc)} className="text-[#FF5722] hover:underline">Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredDocs.length === 0 && (
                  <tr>
                    <td colSpan={11} className="text-center text-[#B8C1EC] py-6">
                      No documents found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {/* Export Buttons */}
          <div className="flex gap-3 mt-4 justify-center">
            <button onClick={() => exportCSV(filteredDocs)} className="bg-[#00ADB5] hover:bg-[#FF5722] text-white px-4 py-2 rounded shadow font-semibold">
              Export CSV
            </button>
            <button onClick={() => exportXLSX(filteredDocs)} className="bg-[#FF5722] hover:bg-[#00ADB5] text-white px-4 py-2 rounded shadow font-semibold">
              Export XLSX
            </button>
            <button onClick={() => exportPDF(filteredDocs)} className="bg-[#B8C1EC] hover:bg-[#00ADB5] text-white px-4 py-2 rounded shadow font-semibold">
              Export PDF
            </button>
          </div>
        </section>

        {/* History Log / Audit Trail */}
        <section className="glass-card mt-8">
          <h2 className="text-lg font-bold mb-4 text-[#00ADB5]">Audit Trail</h2>
          <div className="space-y-4">
            {filteredDocs.map(doc => (
              <div key={doc.id}>
                <div className="font-semibold text-[#00ADB5]">{doc.name}</div>
                <ul className="text-xs text-[#B8C1EC] ml-4 mt-1 space-y-1">
                  {doc.history.map((h, i) => (
                    <li key={i}>
                      [{h.time}] {h.action} by {h.user}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {filteredDocs.length === 0 && (
              <div className="text-[#B8C1EC] text-sm">No history to show.</div>
            )}
          </div>
        </section>
      </div>
      {/* Footer */}
      <footer className="w-full mt-12 py-6 flex justify-center items-center">
  <p className="text-[#B8C1EC] text-center text-sm font-semibold glow-text">
          Upload, track, and manage all compliance-related files and deadlines.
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
          text-shadow: 0 0 8px #e879f9, 0 0 16px #a78bfa;
        }
      `}</style>
      {/* Viewer modal - lightweight and self-contained */}
      {showViewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded shadow-lg max-w-5xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-3 border-b">
              <div className="font-semibold text-black">Viewing: {viewerName}</div>
              <div>
                <button className="px-3 py-1 mr-2 bg-gray-100 rounded" onClick={() => { window.open(viewerUrl, '_blank'); }}>Open in new tab</button>
                <button className="px-3 py-1 bg-red-100 rounded" onClick={() => setShowViewer(false)}>Close</button>
              </div>
            </div>
            <div className="p-3 h-[80vh] overflow-auto bg-white">
              {viewerType === 'pdf' ? (
                <iframe title={viewerName} src={viewerUrl} className="w-full h-full border" />
              ) : viewerType === 'info' ? (
                <pre className="whitespace-pre-wrap text-black">{viewerInfo}</pre>
              ) : (
                <div className="text-black">
                  <p className="mb-2">Preview not available for this file type.</p>
                  <a className="text-blue-600 underline" href={viewerUrl} target="_blank" rel="noreferrer">Download {viewerName}</a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// simulate a calendar reminder for tomorrow
window.dispatchEvent(new CustomEvent('calendar:updated', { detail: { test: true } }));
// then add an optimistic reminder to the page state (for manual testing in dev only)