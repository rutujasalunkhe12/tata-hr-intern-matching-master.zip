export interface InternInput {
  skills: string[];
  branch: string;
  preferred_domain: string;
  cgpa: number;
  intern_type: string;
}

export interface GuideInput {
  id: string;
  full_name: string;
  required_skills: string[];
  expertise_domains: string[];
  preferred_intern_types: string[];
  current_intern_count: number;
  max_capacity: number;
}

export interface MatchResult {
  guide_id: string;
  total_score: number;
  skill_score: number;
  domain_score: number;
  cgpa_score: number;
  matched_skills: string[];
  total_guide_skills: number;
  current_intern_count: number;
}

function skillScore(
  internSkills: string[],
  guideSkills: string[],
): { score: number; matched: string[] } {
  if (guideSkills.length === 0) return { score: 0, matched: [] };

  const lower = internSkills.map((s) => s.toLowerCase());
  const matched = guideSkills.filter((gs) => lower.includes(gs.toLowerCase()));

  return {
    score: matched.length / guideSkills.length,
    matched,
  };
}

function domainScore(
  branch: string,
  preferredDomain: string,
  expertiseDomains: string[],
): number {
  const bLow = branch.toLowerCase();
  const pLow = preferredDomain.toLowerCase();
  const eLow = expertiseDomains.map((d) => d.toLowerCase());

  // Full match: exact equality
  if (eLow.some((e) => e === bLow || e === pLow)) return 1.0;

  // Partial match: substring containment
  if (
    eLow.some(
      (e) =>
        e.includes(bLow) ||
        bLow.includes(e) ||
        e.includes(pLow) ||
        pLow.includes(e),
    )
  )
    return 0.5;

  return 0.0;
}

function cgpaScore(cgpa: number): number {
  return Math.min(cgpa / 10, 1.0);
}

export function rankGuides(
  intern: InternInput,
  guides: GuideInput[],
): MatchResult[] {
  const eligible = guides.filter(
    (g) => g.current_intern_count < g.max_capacity,
  );

  const results: MatchResult[] = eligible.map((guide) => {
    const { score: ss, matched } = skillScore(intern.skills, guide.required_skills);
    const ds = domainScore(intern.branch, intern.preferred_domain, guide.expertise_domains);
    const cs = cgpaScore(intern.cgpa);

    const total = ss * 0.4 + ds * 0.4 + cs * 0.2;

    return {
      guide_id: guide.id,
      total_score: Math.round(total * 10000) / 10000,
      skill_score: Math.round(ss * 10000) / 10000,
      domain_score: ds,
      cgpa_score: Math.round(cs * 10000) / 10000,
      matched_skills: matched,
      total_guide_skills: guide.required_skills.length,
      current_intern_count: guide.current_intern_count,
    };
  });

  return results.sort((a, b) => {
    const diff = b.total_score - a.total_score;
    if (Math.abs(diff) > 0.0001) return diff;
    return a.current_intern_count - b.current_intern_count;
  });
}

// Same as rankGuides but includes full guides (for waitlist display)
export function rankAllGuides(
  intern: InternInput,
  guides: GuideInput[],
): MatchResult[] {
  const results: MatchResult[] = guides.map((guide) => {
    const { score: ss, matched } = skillScore(intern.skills, guide.required_skills);
    const ds = domainScore(intern.branch, intern.preferred_domain, guide.expertise_domains);
    const cs = cgpaScore(intern.cgpa);
    const total = ss * 0.4 + ds * 0.4 + cs * 0.2;

    return {
      guide_id: guide.id,
      total_score: Math.round(total * 10000) / 10000,
      skill_score: Math.round(ss * 10000) / 10000,
      domain_score: ds,
      cgpa_score: Math.round(cs * 10000) / 10000,
      matched_skills: matched,
      total_guide_skills: guide.required_skills.length,
      current_intern_count: guide.current_intern_count,
    };
  });

  return results.sort((a, b) => b.total_score - a.total_score);
}
