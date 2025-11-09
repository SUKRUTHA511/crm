export async function fetchSummary() {
  const res = await fetch("/api/summary");
  return await res.json();
}

export async function fetchLeadsTrend() {
  const res = await fetch("/api/leads");
  return await res.json();
}

export async function fetchRecentLeads() {
  // Fallback: server provides /api/leads; take latest 5 entries for dashboard preview
  const res = await fetch("/api/leads");
  const data = await res.json();
  if (Array.isArray(data)) return data.slice(0, 5);
  // support other shapes
  if (data && Array.isArray(data.rows)) return data.rows.slice(0,5);
  return [];
}

export async function fetchESGBreakdown() {
  const res = await fetch("/api/esg-breakdown");
  return await res.json();
}