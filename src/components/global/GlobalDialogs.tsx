import { useStore } from '../../store/store'
import { useUI } from '../../store/ui'
import { CompleteTask } from '../forms/CompleteTask'
import { DoubtEditor } from '../forms/DoubtEditor'
import { SessionRating } from '../forms/SessionRating'
import { TaskEditor } from '../forms/TaskEditor'
import { TopicReview } from '../forms/TopicReview'

/** App-wide dialogs, opened from anywhere through the UI store. */
export function GlobalDialogs() {
  const { taskEditor, closeTask, doubtEditor, closeDoubt, reviewTopicId, reviewTopic, completeTaskId, askCompletion } = useUI()
  const pendingRating = useStore((s) => s.pendingRating)

  return (
    <>
      {taskEditor && (
        <TaskEditor
          key={taskEditor.task?.id ?? 'new'}
          task={taskEditor.task}
          defaults={taskEditor.defaults}
          onClose={closeTask}
        />
      )}
      {doubtEditor && (
        <DoubtEditor
          key={doubtEditor.doubt?.id ?? 'new'}
          doubt={doubtEditor.doubt}
          defaults={doubtEditor.defaults}
          onClose={closeDoubt}
        />
      )}
      {reviewTopicId && <TopicReview key={reviewTopicId} topicId={reviewTopicId} onClose={() => reviewTopic(null)} />}
      {completeTaskId && <CompleteTask key={completeTaskId} taskId={completeTaskId} onClose={() => askCompletion(null)} />}
      {pendingRating && !taskEditor && !completeTaskId && <SessionRating key={pendingRating} sessionId={pendingRating} />}
    </>
  )
}
