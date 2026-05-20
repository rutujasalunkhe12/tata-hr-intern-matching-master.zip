import { Intern, Guide, DashboardData, MatchResult } from '../types';

const BASE = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api`;

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json();
}

// ── Dashboard ────────────────────────────────────────────────────────────────
export const getDashboard = () => req<DashboardData>('/dashboard');

// ── Interns ──────────────────────────────────────────────────────────────────
export const getInterns = (params?: Record<string, string>) => {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '';
  return req<Intern[]>(`/interns${qs}`);
};

export const getIntern = (id: string) => req<Intern>(`/interns/${id}`);

export const createIntern = (data: Partial<Intern>) =>
  req<{ intern: Intern; match_result: MatchResult[]; match_log: unknown }>(
    '/interns',
    { method: 'POST', body: JSON.stringify(data) },
  );

export const confirmMatch = (id: string, guideId?: string, notes?: string) =>
  req<Intern>(`/interns/${id}/confirm`, {
    method: 'PATCH',
    body: JSON.stringify({ guide_id: guideId, notes }),
  });

export const completeIntern = (id: string) =>
  req<{ intern: Intern; newly_matched_from_waitlist: string[] }>(
    `/interns/${id}/complete`,
    { method: 'PATCH', body: JSON.stringify({}) },
  );

export const updateInternProject = (id: string, data: { project_title: string; project_details: string }) =>
  req<Intern>(`/interns/${id}/project`, { method: 'PATCH', body: JSON.stringify(data) });

// ── Guides ───────────────────────────────────────────────────────────────────
export const getGuides = () => req<Guide[]>('/guides');

export const getGuide = (id: string) => req<Guide>(`/guides/${id}`);

export const createGuide = (data: Partial<Guide>) =>
  req<Guide>('/guides', { method: 'POST', body: JSON.stringify(data) });

export const updateGuide = (id: string, data: Partial<Guide>) =>
  req<Guide>(`/guides/${id}`, { method: 'PUT', body: JSON.stringify(data) });

// ── Matching ─────────────────────────────────────────────────────────────────
export const getMatches = (internId: string) =>
  req<{ intern: Intern; matches: MatchResult[] }>(`/match/${internId}`);

export const runWaitlistMatching = () =>
  req<{ processed: number; newly_matched: number; matched_intern_ids: string[] }>(
    '/match/run',
    { method: 'POST', body: JSON.stringify({}) },
  );

// ── Import ───────────────────────────────────────────────────────────────────
export const importInternsFile = (file: File) => {
  const form = new FormData();
  form.append('file', file);
  return fetch(`${BASE}/interns/import`, {
    method: 'POST',
    body: form,
  }).then(async (r) => {
    if (!r.ok) {
      const body = await r.json().catch(() => ({}));
      throw new Error(body.error || `Import failed: ${r.status}`);
    }
    return r.json();
  });
};

// ── Autocomplete helpers ─────────────────────────────────────────────────────
export async function getAllSkillSuggestions(): Promise<string[]> {
  const [interns, guides] = await Promise.all([getInterns(), getGuides()]);
  const set = new Set<string>();
  interns.forEach((i) => i.skills.forEach((s) => set.add(s)));
  guides.forEach((g) => g.required_skills.forEach((s) => set.add(s)));
  return Array.from(set).sort();
}

export async function getAllDomainSuggestions(): Promise<string[]> {
  const guides = await getGuides();
  const set = new Set<string>();
  guides.forEach((g) => g.expertise_domains.forEach((d) => set.add(d)));
  return Array.from(set).sort();
}
