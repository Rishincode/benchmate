import { Link } from 'react-router-dom'
import { PageHeader } from '../components/common/PageHeader'
import { usePageTitle } from '../store/title'

export function NotFound() {
  usePageTitle('Not found')
  return (
    <div style={{ display: 'grid', gap: 20, justifyItems: 'start', paddingTop: '6vh' }}>
      <span className="stamp stamp--danger" style={{ fontSize: 14 }}>
        Absent
      </span>
      <PageHeader
        title="This page bunked."
        lede="Whatever was here isn’t any more, or never was. Your data is fine."
      />
      <Link to="/" className="btn btn--primary">
        Back to today
      </Link>
    </div>
  )
}
