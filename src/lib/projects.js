export function filterProjects(projects, filter) {
  if (filter === 'analysis') return projects.filter(p => p.categories.includes('analysis'))
  if (filter === 'uiux') {
    return projects.filter(p => p.categories.some(c => c === 'design' || c === 'research'))
  }
  return projects
}
