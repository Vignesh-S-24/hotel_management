import { useState } from 'react'
import { MessageSquare, Pencil, UserCheck } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonInput from '../../../components/common/CommonInput'
import { Skeleton } from '../../../components/common/CommonLoader'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import {
  useAddMaintenanceComment,
  useAssignMaintenance,
  useMaintenance,
  useUpdateMaintenance,
} from '../../../hooks/maintenance/useMaintenanceHooks'
import { useAuth } from '../../../context/AuthContext'
import { useUsers } from '../../../hooks/users/useUsersHooks'
import { ROLES } from '../../../utils/constants'

export default function MaintenanceDetails({ ticket, onClose }) {
  const ticketId = ticket?._id || ticket?.id
  const { data: ticketRes, isLoading } = useMaintenance(ticketId)
  const { user } = useAuth()
  const { data: usersRes } = useUsers(undefined, {
    enabled: user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR,
  })
  const assignMutation = useAssignMaintenance()
  const updateMutation = useUpdateMaintenance()
  const commentMutation = useAddMaintenanceComment()

  const [assignTo, setAssignTo] = useState('')
  const [commentText, setCommentText] = useState('')
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ title: '', description: '', priority: 'medium' })

  const detail = ticketRes?.data || ticket
  if (!detail) return null

  const staffList = Array.isArray(usersRes?.data?.users)
    ? usersRes.data.users
    : Array.isArray(usersRes?.data)
      ? usersRes.data
      : []

  const handleAssign = async (e) => {
    e.preventDefault()
    if (!assignTo) return
    try {
      await assignMutation.mutateAsync({
        id: ticketId,
        data: { assignedTo: assignTo },
      })
      setAssignTo('')
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim()) return
    try {
      await commentMutation.mutateAsync({
        id: ticketId,
        data: { message: commentText.trim() },
      })
      setCommentText('')
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const openEdit = () => {
    setEditForm({
      title: detail.title || '',
      description: detail.description || '',
      priority: detail.priority || 'medium',
    })
    setEditOpen(true)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    try {
      await updateMutation.mutateAsync({
        id: ticketId,
        data: {
          title: editForm.title.trim(),
          description: editForm.description.trim(),
          priority: editForm.priority,
        },
      })
      setEditOpen(false)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  return (
    <>
      <CommonDrawer
        open={Boolean(ticket)}
        onClose={onClose}
        title={detail.title || 'Maintenance Ticket'}
        description={`${detail.ticketNumber || ''} · ${detail.category || ''}`}
        width="sm:max-w-lg"
        footer={
          <div className="flex w-full items-center justify-between">
            <CommonButton variant="secondary" icon={Pencil} onClick={openEdit}>
              Edit Ticket
            </CommonButton>
            <CommonButton variant="secondary" onClick={onClose}>
              Close
            </CommonButton>
          </div>
        }
      >
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-border bg-surface-muted p-3 space-y-2">
              <div className="flex items-center justify-between">
                <CommonBadge variant="info">{detail.status}</CommonBadge>
                <CommonBadge variant="warning">{detail.priority}</CommonBadge>
              </div>
              <p className="text-text-primary">{detail.description}</p>
              <div className="text-text-secondary">
                Assigned: <strong className="text-text-primary">{detail.assignedTo?.name || 'Unassigned'}</strong>
              </div>
            </div>

            {/* Assign Technician (POST /maintenance/{id}/assign) */}
            <form onSubmit={handleAssign} className="rounded-xl border border-border bg-card p-3 space-y-2">
              <div className="font-semibold text-text-primary flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-primary" />
                Assign Staff
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <CommonSelect
                    placeholder="Select staff"
                    value={assignTo}
                    onChange={(e) => setAssignTo(e.target.value)}
                    options={staffList.map((u) => ({ value: u._id || u.id, label: `${u.name} (${u.role})` }))}
                  />
                </div>
                <CommonButton type="submit" size="sm" loading={assignMutation.isPending}>
                  Assign
                </CommonButton>
              </div>
            </form>

            {/* Comments (POST /maintenance/{id}/comments) */}
            <div className="rounded-xl border border-border bg-card p-3 space-y-2">
              <div className="font-semibold text-text-primary flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-primary" />
                Comments ({detail.comments?.length || 0})
              </div>
              {detail.comments?.length > 0 && (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {detail.comments.map((c, idx) => (
                    <div key={c._id || idx} className="p-2 rounded bg-surface-muted text-text-primary">
                      {c.message}
                    </div>
                  ))}
                </div>
              )}
              <form onSubmit={handleAddComment} className="flex items-end gap-2 pt-1">
                <div className="flex-1">
                  <CommonInput
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                </div>
                <CommonButton type="submit" size="sm" loading={commentMutation.isPending}>
                  Send
                </CommonButton>
              </form>
            </div>
          </div>
        )}
      </CommonDrawer>

      <CommonModal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Maintenance Ticket">
        <form onSubmit={handleUpdate} className="space-y-4">
          <CommonInput
            label="Title"
            value={editForm.title}
            onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
            required
          />
          <CommonInput
            label="Description"
            multiline
            rows={3}
            value={editForm.description}
            onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
            required
          />
          <CommonSelect
            label="Priority"
            value={editForm.priority}
            onChange={(e) => setEditForm((p) => ({ ...p, priority: e.target.value }))}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'urgent', label: 'Urgent' },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <CommonButton type="button" variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </CommonButton>
            <CommonButton type="submit" loading={updateMutation.isPending}>
              Save Changes
            </CommonButton>
          </div>
        </form>
      </CommonModal>
    </>
  )
}
