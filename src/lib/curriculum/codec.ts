import type { SortedProblem, CurriculumTopic } from '@/lib/types';

// Dictionary encoding keeps the full catalog and all prerequisites in one file under 1MB.
// Rows: id, title, slug, difficulty, importance, topic, acceptance, paid, prerequisites, tags.
const difficulties = ['Easy', 'Medium', 'Hard'] as const;
const importances = ['Core', 'Practice', 'Optional'] as const;
interface PackedCatalog {
  format: 'compact-v1'; topics: string[]; tags: string[]; problems: unknown[][];
}

export function encodeCatalog(problems: SortedProblem[], topics: string[]): PackedCatalog {
  const tags = [...new Set(problems.flatMap(p=>p.topics))].sort();
  return {format:'compact-v1', topics, tags, problems:problems.map(p=>[
    p.id,p.title,p.slug,difficulties.indexOf(p.difficulty),importances.indexOf(p.importance),topics.indexOf(p.curriculumTopic),
    Math.round(p.acceptanceRate*100)/100,p.paidOnly ? 1 : 0,(p.prerequisites ?? []).map(t=>topics.indexOf(t)),p.topics.map(t=>tags.indexOf(t)),
  ])};
}

export function decodeCatalog(value: unknown): SortedProblem[] {
  // Accept an ordinary array as an import source; newly generated output is compact-v1.
  if (Array.isArray(value)) return value as SortedProblem[];
  const catalog = value as PackedCatalog;
  if (!catalog || catalog.format !== 'compact-v1' || !Array.isArray(catalog.topics) || !Array.isArray(catalog.tags) || !Array.isArray(catalog.problems)) throw new Error('Invalid curriculum format');
  const topicAt = (index: unknown): string => {
    if (typeof index !== 'number' || !Number.isInteger(index) || !catalog.topics[index]) throw new Error('Invalid curriculum topic reference');
    return catalog.topics[index];
  };
  return catalog.problems.map(row=>{
    if (!Array.isArray(row) || row.length !== 10) throw new Error('Invalid curriculum row');
    const [id,title,slug,diff,importance,topic,acceptance,paid,prereqs,tags] = row;
    if (typeof id !== 'number' || !Number.isInteger(id) || typeof title !== 'string' || typeof slug !== 'string' ||
      typeof diff !== 'number' || !difficulties[diff] || typeof importance !== 'number' || !importances[importance] ||
      typeof acceptance !== 'number' || !Array.isArray(prereqs) || !Array.isArray(tags) || (paid !== 0 && paid !== 1)) throw new Error('Invalid curriculum row values');
    const curriculumTopic = topicAt(topic) as CurriculumTopic;
    const topicPosition = Number(topic) + 1;
    return {id,title,slug,difficulty:difficulties[diff],importance:importances[importance],curriculumTopic,topicPosition,
      acceptanceRate:acceptance,paidOnly:paid === 1,sortOrder:topicPosition*1000 + [0,500,800][diff],companies:[],
      prerequisites:prereqs.map(topicAt),topics:tags.map(index=>{
        if (typeof index !== 'number' || !Number.isInteger(index) || !catalog.tags[index]) throw new Error('Invalid curriculum tag reference');
        return catalog.tags[index];
      })};
  });
}
