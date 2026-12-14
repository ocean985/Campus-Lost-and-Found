import { useEffect } from 'react'
import { Link } from 'react-router-dom'

// The five people who built the project, in the order they present, with what each worked on.
const TEAM = [
  {
    name: 'Betel Gurara',
    role: 'Project overview',
    did: 'The problem, our idea and the major features',
    github: 'BetelJambo-tech',
    linkedin: 'betel-gurara',
  },
  {
    name: 'Saron Gebremichael',
    role: 'System design and user’s manual',
    did: 'User workflow, system design and the User’s Manual',
    github: 'Saron292',
    linkedin: 'saron-gebremichael',
  },
  {
    name: 'Ocean Panta',
    role: 'Backend',
    did: 'Flask REST API, SQLite database and the pytest suite',
    github: 'ocean985',
    linkedin: 'ocean-panta-65971a35b',
  },
  {
    name: 'Tutu Mtetwa',
    role: 'Frontend',
    did: 'React frontend, 3D campus map, Postman tests and CI',
    github: 'tutumtetwa',
    linkedin: 'tutu-mtetwa',
  },
  {
    name: 'Eyael Lera',
    role: 'Testing and live demo',
    did: 'Testing, the live demo, results and how we worked',
    github: 'Eyael-l',
    linkedin: 'eyaelmlera',
  },
]

// Brand marks drawn inline (the icon library no longer ships logos).
function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

function LinkedInMark() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">
      <path d="M0 1.15C0 .52.52 0 1.17 0h13.66C15.48 0 16 .52 16 1.15v13.7c0 .63-.52 1.15-1.17 1.15H1.17C.52 16 0 15.48 0 14.85V1.15zM4.94 13.4V6.17h-2.4v7.23h2.4zM3.74 5.18c.84 0 1.36-.55 1.36-1.25-.02-.71-.52-1.25-1.34-1.25-.82 0-1.36.54-1.36 1.25 0 .7.52 1.25 1.33 1.25h.01zM6.27 13.4h2.4V9.36c0-.21.02-.43.08-.58.17-.43.57-.88 1.23-.88.87 0 1.21.66 1.21 1.63v3.87h2.4V9.26c0-2.22-1.18-3.25-2.76-3.25-1.3 0-1.86.72-2.18 1.22h.02V6.17h-2.4c.03.68 0 7.23 0 7.23z" />
    </svg>
  )
}

// /team — who built Campus Lost & Found, with links to each member's GitHub and LinkedIn.
export default function Team() {
  useEffect(() => {
    document.title = 'The team · Campus Lost & Found'
  }, [])
  return (
    <div className="team-page">
      <h1>The team</h1>
      <p className="team-lede">
        Five students in CS 315 Internet Programming, Fall 2026, at Truman State University.
        Every change went through a pull request reviewed by another member.
      </p>
      <ul className="team-grid">
        {TEAM.map((m) => (
          <li key={m.github} className="team-card">
            <span className="team-initials" aria-hidden="true">
              {m.name.split(' ').map((w) => w[0]).join('')}
            </span>
            <h2>{m.name}</h2>
            <p className="team-role">{m.role}</p>
            <p className="team-did">{m.did}</p>
            <div className="team-links">
              <a href={`https://github.com/${m.github}`} target="_blank" rel="noopener noreferrer"
                 aria-label={`${m.name} on GitHub`}>
                <GitHubMark /> GitHub
              </a>
              <a href={`https://www.linkedin.com/in/${m.linkedin}/`} target="_blank" rel="noopener noreferrer"
                 aria-label={`${m.name} on LinkedIn`}>
                <LinkedInMark /> LinkedIn
              </a>
            </div>
          </li>
        ))}
      </ul>
      <p className="team-foot">
        Code: <a href="https://github.com/ocean985/Campus-Lost-and-Found" target="_blank" rel="noopener noreferrer">
          github.com/ocean985/Campus-Lost-and-Found</a> · <Link to="/slides">Project slides</Link>
      </p>
    </div>
  )
}
