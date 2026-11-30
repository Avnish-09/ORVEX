import type { TaxonomyOption } from '../components/TaxonomySelect'

export type RoadmapActivityDraft = { phase: string; title: string; description: string; resource_url: string | null; resource_source: string | null; sort_order: number; skill_code: string }

export const curatedLearningResources: Record<string, { url: string; source: string }> = {
  python: { url: 'https://docs.python.org/3/tutorial/', source: 'Python official tutorial' },
  pandas: { url: 'https://pandas.pydata.org/docs/getting_started/index.html', source: 'pandas official getting started' },
  sql: { url: 'https://www.postgresql.org/docs/current/tutorial.html', source: 'PostgreSQL official tutorial' },
  postgresql: { url: 'https://www.postgresql.org/docs/current/tutorial.html', source: 'PostgreSQL official tutorial' },
  'machine-learning': { url: 'https://scikit-learn.org/stable/getting_started.html', source: 'scikit-learn official getting started' },
}

export function buildRoadmapActivities(skill: TaxonomyOption | undefined, role: string): RoadmapActivityDraft[] | null {
  if (!skill || skill.custom || skill.canonical !== true || !role.trim()) return null
  const resource = curatedLearningResources[skill.id] ?? null
  return [
    { phase: 'Learn', title: `Map the fundamentals of ${skill.name}`, description: resource ? `Review this curated reference for ${skill.name}; record the concepts relevant to ${role}.` : `Find a reputable reference for ${skill.name}; record its source and the concepts relevant to ${role}.`, resource_url: resource?.url ?? null, resource_source: resource?.source ?? null, sort_order: 1, skill_code: skill.id },
    { phase: 'Practice', title: `Practice ${skill.name} on a focused exercise`, description: 'Complete a small exercise and record what you tried, what failed, and what you changed.', resource_url: null, resource_source: null, sort_order: 2, skill_code: skill.id },
    { phase: 'Demonstrate', title: `Show ${skill.name} in a piece of work`, description: `Create a small artifact related to ${role} and link the project when it is ready.`, resource_url: null, resource_source: null, sort_order: 3, skill_code: skill.id },
  ]
}
