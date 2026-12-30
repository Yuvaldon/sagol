import { PageTop } from '../manage/PageTop'
import { NoticeCards } from '../NoticeCards'
import { PageFrame } from '../PageFrame'

// The notifications of a phone (D-523): a page like every inner page, which the bell of "היום" opens.

const STAY = () => undefined

export function NoticesPage() {
  return (
    <PageFrame>
      <PageTop titleKey="me.notificationsTitle" />
      <NoticeCards onGo={STAY} />
    </PageFrame>
  )
}
