import { Link } from 'react-router'
import { Empty } from '../components/ui'
import { useTitle } from '../lib/hooks'

export function NotFound({ title = 'ページが見つかりません' }: { title?: string }) {
  useTitle(title)
  return (
    <Empty title={title}>
      <Link to="/" className="btn-primary">
        ホームにもどる
      </Link>
    </Empty>
  )
}
