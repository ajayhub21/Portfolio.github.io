import type { ProjectVisual as VisualKind } from '../../data/projects'
import styles from './ProjectVisual.module.css'

/**
 * Explanatory diagrams instead of screenshots: enterprise work is confidential,
 * so each visual shows *how* the system works rather than a fake UI.
 */
export function ProjectVisual({ kind }: { kind: VisualKind }) {
  return (
    <div className={styles.visual} data-kind={kind} aria-hidden="true">
      {kind === 'architecture' && <Architecture />}
      {kind === 'form-builder' && <FormBuilder />}
      {kind === 'realtime' && <Realtime />}
      {kind === 'ocr' && <Ocr />}
      {kind === 'portfolio' && <Portfolio />}
    </div>
  )
}

function Architecture() {
  return (
    <div className={styles.arch}>
      <div className={styles.legacyRow}>
        {['Legacy app A', 'Legacy app B', 'Legacy app C'].map((label) => (
          <span key={label} className={styles.legacy}>
            {label}
          </span>
        ))}
      </div>
      <div className={styles.merge}>
        <span />
        <span />
        <span />
      </div>
      <div className={styles.shell}>
        <p className={styles.nodeLabel}>App shell · host</p>
        <div className={styles.modules}>
          {['Module', 'Module', 'Module'].map((label, i) => (
            <span key={i} className={styles.module}>
              {label} {String.fromCharCode(65 + i)}
            </span>
          ))}
        </div>
        <div className={styles.shared}>
          <span>Shared UI · 15+ components</span>
          <span>RTK Query data layer</span>
          <span>Real-time hub</span>
        </div>
      </div>
    </div>
  )
}

function FormBuilder() {
  return (
    <div className={styles.form}>
      <pre className={styles.code}>
        <code>
          <span className={styles.p}>{'{'}</span>
          {'\n  '}
          <span className={styles.k}>"field"</span>: <span className={styles.s}>"flightNo"</span>,{'\n  '}
          <span className={styles.k}>"type"</span>: <span className={styles.s}>"text"</span>,{'\n  '}
          <span className={styles.k}>"required"</span>: <span className={styles.n}>true</span>
          {'\n'}
          <span className={styles.p}>{'}'}</span>
        </code>
      </pre>
      <span className={styles.arrow}>→</span>
      <div className={styles.rendered}>
        <span className={styles.fieldLabel}>
          Flight no. <em>*</em>
        </span>
        <span className={styles.input} />
        <span className={styles.fieldLabel}>Status</span>
        <span className={`${styles.input} ${styles.select}`} />
        <span className={styles.submit} />
      </div>
    </div>
  )
}

function Realtime() {
  return (
    <div className={styles.rt}>
      <span className={styles.hub}>Web PubSub</span>
      <span className={styles.ring} />
      {['mount → join', 'unmount → leave', 'reconnect → restore'].map((label, i) => (
        <span key={label} className={styles.client} data-pos={i}>
          {label}
        </span>
      ))}
    </div>
  )
}

function Ocr() {
  return (
    <div className={styles.ocr}>
      <div className={styles.plate}>
        <span className={styles.bbox}>
          <span className={styles.bboxTag}>ULD</span>
          AKE 12345 XY
        </span>
      </div>
      <ol className={styles.pipeline}>
        <li>YOLO</li>
        <li>OpenCV</li>
        <li>PaddleOCR</li>
        <li>FastAPI</li>
      </ol>
    </div>
  )
}

function Portfolio() {
  return (
    <div className={styles.tree}>
      <code>
        src/
        {'\n'}├─ components/
        {'\n'}│  ├─ sections/
        {'\n'}│  └─ ui/
        {'\n'}├─ data/
        {'\n'}└─ styles/tokens.css
      </code>
    </div>
  )
}
