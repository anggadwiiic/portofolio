import { CaseIcon } from './CaseIcons.jsx'

function formatIndex(n) {
  return String(n).padStart(2, '0')
}

export default function ProblemGoalGrid({ block }) {
  const { problems, goal } = block

  return (
    <div className="cv-problem-goal">
      <ul className="cv-problem-grid" data-count={problems.length}>
        {problems.map((item, i) => (
          <li key={i} className="cv-problem-cell">
            <span className="cv-icon-wrap">
              <CaseIcon name={item.icon} />
            </span>
            <span className="cv-num mono">{formatIndex(i + 1)}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>

      <div className="cv-goal-panel">
        <p className="cv-goal-eyebrow mono">{goal.eyebrow}</p>
        <h3>{goal.title}</h3>
        <p>{goal.text}</p>
      </div>
    </div>
  )
}
