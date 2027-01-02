import { ArrowRight } from '@phosphor-icons/react/dist/ssr/ArrowRight'
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight'
import { Container } from '../layout/Controls.jsx'
import { ArtifactGallery, EvidenceFindings } from './ArtifactGallery.jsx'
import {
  DeliverablesStrip,
  FindingsGrid,
  RequirementsExplorer,
  ResearchSynthesis,
} from './EvidenceExplorers.jsx'
import InteractiveCheckpoints from './InteractiveCheckpoints.jsx'
import ProblemGoalGrid from './ProblemGoalGrid.jsx'
import { ProcessFlow, TeamComposition } from './ProcessFlow.jsx'
import PrototypeStage from './PrototypeStage.jsx'
import StakeholderExplorer from './StakeholderExplorer.jsx'
import WorkflowComparison from './WorkflowComparison.jsx'
import DesignSystemShowcase from './parcelin/DesignSystemShowcase.jsx'

function formatIndex(number) {
  return String(number).padStart(2, '0')
}

function renderNarrativeScope(study) {
  const { labels, context, audience, scope } = study
  const rows = [
    { key: 'context', label: labels.context, value: context },
    { key: 'audience', label: labels.audience, value: audience },
    { key: 'scope', label: labels.scope, value: scope },
  ].filter(row => row.value)

  if (!rows.length) return null

  return (
    <dl className="case-scope-brief">
      {rows.map(row => (
        <div key={row.key} className="case-scope-item">
          <dt className="mono">{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function renderBlock(block, index, study) {
  const { labels } = study
  switch (block.type) {
    case 'summary':
      return <div key={index} className="case-block-summary">{renderNarrativeScope(study)}</div>

    case 'paragraph':
      return (
        <div key={index} className="case-prose-item">
          {block.title && <h3>{block.title}</h3>}
          <p>{block.text}</p>
        </div>
      )

    case 'workflow':
      return <ProcessFlow key={index} block={block} />

    case 'team':
      return <TeamComposition key={index} block={block} />

    case 'problem-goal':
      return <ProblemGoalGrid key={index} block={block} />

    case 'stakeholders':
      return <StakeholderExplorer key={index} block={block} />

    case 'comparison':
      return <WorkflowComparison key={index} block={block} labels={labels} />

    case 'checkpoints':
      return <InteractiveCheckpoints key={index} block={block} />

    case 'categories':
      return <RequirementsExplorer key={index} block={block} />

    case 'deliverables':
      return <DeliverablesStrip key={index} block={block} />

    case 'findings-grid':
      return <FindingsGrid key={index} block={block} />

    case 'evidence-map':
      return <ResearchSynthesis key={index} block={block} labels={labels} />

    case 'artifacts':
      return <ArtifactGallery key={index} block={block} />

    case 'evidence-findings':
      return <EvidenceFindings key={index} block={block} labels={labels} />

    case 'design-system':
      return <DesignSystemShowcase key={index} block={block} />

    case 'list':
    case 'findings':
    case 'metrics':
      return (
        <div key={index} className={`case-points case-points--${block.type}`}>
          {block.title && <h3 className="case-block-heading">{block.title}</h3>}
          <ul className="case-points-grid" data-count={block.items.length}>
            {block.items.map((item, i) => (
              <li key={i} className="case-point-cell">
                <p>{item}</p>
              </li>
            ))}
          </ul>
        </div>
      )

    case 'process':
      return (
        <div key={index} className="case-process">
          <div className="case-process-header">
            <p className="case-process-label mono">{block.label}</p>
            <h3>{block.title}</h3>
          </div>
          <ol className="case-process-steps">
            {block.steps.map((step, i) => (
              <li key={i} className="case-process-step">
                <div className="case-process-step-top">
                  <span className="case-item-num mono">{formatIndex(i + 1)}</span>
                  {i < block.steps.length - 1 && (
                    <ArrowRight className="case-step-arrow" aria-hidden="true" weight="bold" />
                  )}
                </div>
                <h4>{step.label}</h4>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          {block.takeaway && (
            <div className="case-takeaway">
              <span className="case-takeaway-label mono">{labels.takeaway}</span>
              <p>{block.takeaway}</p>
            </div>
          )}
        </div>
      )

    case 'synthesis':
      return (
        <div key={index} className="case-synthesis">
          <div className="case-synthesis-head">
            <h3>{block.title}</h3>
          </div>
          <ul className="case-synthesis-list">
            {block.items.map((pair, i) => (
              <li key={i} className="case-synthesis-row">
                <div className="case-synthesis-col">
                  <span className="case-synthesis-tag case-synthesis-tag--finding mono">
                    {labels.finding}
                  </span>
                  <p>{pair.finding}</p>
                </div>
                <div className="case-synthesis-col">
                  <span className="case-synthesis-tag case-synthesis-tag--implication mono">
                    {labels.implication}
                  </span>
                  <p>{pair.implication}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )

    case 'image':
    case 'diagram':
      return (
        <figure key={index} className={`case-figure case-figure--${block.type}`}>
          <div className="case-figure-frame">
            <img
              src={block.src}
              alt={block.alt}
              width={block.width}
              height={block.height}
              loading="lazy"
              decoding="async"
            />
          </div>
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      )

    case 'prototype':
      return <PrototypeStage key={index} block={block} labels={labels} />

    case 'resources':
      return (
        <ul key={index} className="case-resource-list">
          {block.links.map((link, i) => (
            <li key={i}>
              <a className="case-resource-link mono" href={link.href} target="_blank" rel="noopener noreferrer">
                <span>{link.label}</span>
                <ArrowUpRight aria-hidden="true" weight="bold" />
              </a>
            </li>
          ))}
        </ul>
      )

    default:
      return null
  }
}

export default function SectionBlocks({ section, index, study }) {
  const { id, title, blocks } = section
  const { labels } = study

  const hasStructured = blocks.some(b => b.type !== 'paragraph')
  const synthesisBlock = blocks.find(b => b.type === 'synthesis')

  const introParagraphs = hasStructured ? blocks.filter(b => b.type === 'paragraph') : []
  const bodyBlocks = hasStructured ? blocks.filter(b => b.type !== 'paragraph') : blocks

  return (
    <section id={id} className="case-chapter" aria-labelledby={id + '-title'}>
      <Container className="case-chapter-grid">
        <div className="case-chapter-head">
          <span className="case-chapter-index mono" aria-hidden="true">{formatIndex(index + 1)}</span>
          <h2 id={id + '-title'}>{title}</h2>

          {introParagraphs.map((para, i) => (
            <div key={i} className="case-chapter-intro">
              {para.title && <h3 className="case-chapter-intro-title">{para.title}</h3>}
              <p>{para.text}</p>
            </div>
          ))}

          {synthesisBlock?.attribution && (
            <p className="case-attribution">{synthesisBlock.attribution}</p>
          )}
        </div>

        <div className="case-chapter-body">
          {bodyBlocks.map((block, i) => renderBlock(block, i, study))}
        </div>
      </Container>
    </section>
  )
}
