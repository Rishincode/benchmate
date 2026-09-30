import clsx from 'clsx'
import { band, BAND_LABEL } from '../../lib/retention'
import type { TopicView } from '../../store/hooks'
import { useUI } from '../../store/ui'
import styles from './TopicTile.module.css'

/** A topic drawn as a little jar that drains as you forget it. */
export function TopicTile({ topic }: { topic: TopicView }) {
  const reviewTopic = useUI((s) => s.reviewTopic)
  const b = band(topic.r)
  const pct = topic.r === null ? 0 : Math.round(topic.r * 100)
  return (
    <button
      type="button"
      className={clsx(styles.tile, styles[`tile_${b}`])}
      onClick={() => reviewTopic(topic.id)}
      title={`${topic.name} — ${BAND_LABEL[b]}${topic.r !== null ? ` (${pct}%)` : ''}`}
    >
      <span className={styles.fill} style={{ height: `${pct}%` }} />
      <span className={styles.tileName}>{topic.name}</span>
      <span className={clsx('mono', styles.tilePct)}>{topic.r === null ? 'new' : `${pct}%`}</span>
    </button>
  )
}
