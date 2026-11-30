import type { TaxonomyOption } from '../components/TaxonomySelect'

export type RoadmapActivityDraft = { phase: string; title: string; description: string; resource_url: string | null; resource_source: string | null; sort_order: number; skill_code: string }

export function buildRoadmapActivities(skill: TaxonomyOption | undefined, role: string): RoadmapActivityDraft[] | null {
  if (!skill || skill.custom || skill.canonical !== true || !role.trim()) return null
  let resource: { url: string; source: string } | null = null
  if (skill.id === 'python') resource = { url: 'https://docs.python.org/3/tutorial/', source: 'Python official tutorial' }
  if (skill.id === 'pandas') resource = { url: 'https://pandas.pydata.org/docs/getting_started/index.html', source: 'pandas official getting started' }
  if (['sql', 'postgresql'].includes(skill.id)) resource = { url: 'https://www.postgresql.org/docs/current/tutorial.html', source: 'PostgreSQL official tutorial' }
  return [
    { phase: 'Learn', title: `Map the fundamentals of ${skill.name}`, description: `Review a first-party reference for ${skill.name}; record the concepts relevant to ${role}.`, resource_url: resource?.url ?? null, resource_source: resource?.source ?? null, sort_order: 1, skill_code: skill.id },
    { phase: 'Practice', title: `Practice ${skill.name} on a focused exercise`, description: 'Complete a small exercise and record what you tried, what failed, and what you changed.', resource_url: null, resource_source: null, sort_order: 2, skill_code: skill.id },
    { phase: 'Demonstrate', title: `Show ${skill.name} in a piece of work`, description: `Create a small artifact related to ${role} and link the project when it is ready.`, resource_url: null, resource_source: null, sort_order: 3, skill_code: skill.id },
  ]
}
