const STORAGE_KEY = "mathia-projects";

function readProjects() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function getProjects() {
  return readProjects();
}

export function createProject(name) {
  const cleanName = String(name).trim();

  if (!cleanName) {
    throw new Error("El proyecto necesita un nombre.");
  }

  const projects = readProjects();

  const project = {
    id: crypto.randomUUID(),
    name: cleanName,
    createdAt: new Date().toISOString()
  };

  projects.push(project);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));

  return project;
}

export function deleteProject(id) {
  const projects = readProjects().filter(project => project.id !== id);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  return projects;
}
