"use client"
import { useMemo, useState } from 'react'
import { ChevronRight, Video, Mic, MessageSquare, Search, Filter, MoreHorizontal } from 'lucide-react'
import { useGetMentorsQuery, useUpdateMentorMutation, useCreateMentorMutation } from '@/store/api/mentorsApi'
import { useGetUsersQuery } from '@/store/api/usersApi'
import { useCreateTaskMutation } from '@/store/api/tasksApi'
import { Button, Avatar, Modal, Empty } from '@/components/ui'
import { MENTOR_STAGES } from '@/lib/constants'
import { useCurrentUser } from '@/store/hooks'
import toast from 'react-hot-toast'
import { formatRelative, cn } from '@/lib/utils'

export default function ManagerPipelinePage() {
    const user = useCurrentUser()
    const { data: mentors = [], isLoading } = useGetMentorsQuery()
    const { data: users = [] } = useGetUsersQuery()
    const [createTask] = useCreateTaskMutation()
    const [updateMentor] = useUpdateMentorMutation()
    const [createMentor] = useCreateMentorMutation()

    const [selected, setSelected] = useState<any>()
    const [assignOpen, setAssignOpen] = useState(false)
    const [inviteOpen, setInviteOpen] = useState(false)
    const [bulkMode, setBulkMode] = useState(false)
    const [checked, setChecked] = useState<Record<string, boolean>>({})
    const [form, setForm] = useState({ title: '', description: '', assignedToId: '', dueDate: '' })
    const [inviteForm, setInviteForm] = useState({ name: '', email: '', domain: '' })
    const [search, setSearch] = useState('')
    const [domainFilter, setDomainFilter] = useState<'all' | string>('all')
    const [statusFilter, setStatusFilter] = useState<'all' | string>('all')

    const assignableUsers = users.filter(u => u.role === 'INTERN' && u.squad === user?.squad)

    const byStage = (key: string) => mentors.filter((m: any) => m.stage === key && (user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER' ? m.squad === user.squad : true))

    function openAssign(mentor: any) {
        setSelected(mentor)
        setForm({ title: `Task for ${mentor.name}`, description: '', assignedToId: assignableUsers[0]?.id ?? '', dueDate: '' })
        setAssignOpen(true)
    }

    async function submitAssign() {
        try {
            await createTask({
                title: form.title,
                description: form.description,
                assignedToId: form.assignedToId || undefined,
                assignedById: user?.id,
                squad: selected?.squad ?? user?.squad,
                dueDate: form.dueDate || undefined,
                priority: 'MEDIUM',
                status: 'TODO',
            }).unwrap()
            toast.success('Task assigned')
            setAssignOpen(false)
        } catch (err) { toast.error('Failed to assign task') }
    }

    async function handleInvite() {
        if (!inviteForm.email || !inviteForm.name) return toast.error('Name and email required')
        try {
            await createMentor({ name: inviteForm.name, email: inviteForm.email, domain: inviteForm.domain }).unwrap()
            toast.success('Mentor invited/created')
            setInviteOpen(false)
        } catch { toast.error('Invite failed') }
    }

    async function setMentorStatus(id: string, data: any) {
        try {
            await updateMentor({ id, data }).unwrap()
            toast.success('Updated')
        } catch { toast.error('Update failed') }
    }

    const filtered = useMemo(() => mentors.filter((m: any) => {
        if (domainFilter !== 'all' && String(m.domain) !== domainFilter) return false
        if (statusFilter !== 'all' && String(m.status) !== statusFilter) return false
        if (search) {
            const s = search.toLowerCase()
            return (m.name || '').toLowerCase().includes(s) || (m.email || '').toLowerCase().includes(s)
        }
        return true
    }), [mentors, search, domainFilter, statusFilter])

    if (!mentors.length && !isLoading) return <Empty title="No mentors" description="No mentors available" />

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Manager Pipeline</h1>
                    <p className="text-sm text-gray-500">Assign tasks to interns and track progress across mentor pipeline.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => setInviteOpen(true)}>Invite Mentor</Button>
                </div>
            </div>

            {/* Overview cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                <div className="bg-white p-4 rounded-lg shadow-sm">
                    <div className="text-xs text-gray-500">Total Mentors</div>
                    <div className="text-2xl font-bold">{mentors.length}</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                    <div className="text-xs text-gray-500">Active Mentors</div>
                    <div className="text-2xl font-bold">{mentors.filter(m => m.status === 'active').length}</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                    <div className="text-xs text-gray-500">Inactive / Pending</div>
                    <div className="text-2xl font-bold">{mentors.filter(m => m.status !== 'active').length}</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                    <div className="text-xs text-gray-500">Sessions (This Week)</div>
                    <div className="text-2xl font-bold">—</div>
                </div>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-4">
                {MENTOR_STAGES.map(s => (
                    <div key={s.key} className="flex-shrink-0 w-64 bg-gray-50 rounded-xl p-3">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                                <span className="text-sm font-semibold text-gray-700">{s.label}</span>
                            </div>
                            <span className="text-xs text-gray-400">{byStage(s.key).length}</span>
                        </div>
                        <div className="space-y-2">
                            {byStage(s.key).map((m: any) => (
                                <div key={m.id} className="bg-white border border-gray-200 rounded-lg p-3 cursor-pointer hover:shadow-sm" onClick={() => setSelected(m)}>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Avatar name={m.name} size={28} />
                                            <div className="min-w-0">
                                                <p className="font-medium text-sm truncate">{m.name}</p>
                                                <p className="text-xs text-gray-400 truncate">{m.company ?? '—'}</p>
                                            </div>
                                        </div>
                                        <ChevronRight size={16} className="text-gray-300" />
                                    </div>
                                    <div className="flex items-center gap-2 mt-2">
                                        {m.services?.video && <Video size={14} className="text-green-500" />}
                                        {m.services?.audio && <Mic size={14} className="text-blue-500" />}
                                        {m.services?.chat && <MessageSquare size={14} className="text-purple-500" />}
                                    </div>
                                </div>
                            ))}
                            {byStage(s.key).length === 0 && <div className="text-xs text-gray-400 text-center py-6">Empty</div>}
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-6">
                {/* Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input className="input pl-8" placeholder="Search by name or email" value={search} onChange={e => setSearch(e.target.value)} />
                        </div>
                        <select className="input text-sm" value={domainFilter} onChange={e => setDomainFilter(e.target.value as any)}>
                            <option value="all">All domains</option>
                            <option value="swe">SWE</option>
                            <option value="product">Product</option>
                            <option value="data">Data</option>
                            <option value="design">Design</option>
                        </select>
                        <select className="input text-sm" value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)}>
                            <option value="all">All status</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" onClick={() => setBulkMode(v => !v)}><Filter size={14} /> Bulk</Button>
                        <Button variant="primary" onClick={() => setInviteOpen(true)}>Invite Mentor</Button>
                    </div>
                </div>

                {/* Mentor table */}
                <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase">
                                <th className="px-4 py-3"><input type="checkbox" onChange={e => {
                                    const next = {} as Record<string, boolean>
                                    filtered.forEach(m => next[m.id] = e.target.checked)
                                    setChecked(next)
                                }} /></th>
                                <th className="px-4 py-3">Name</th>
                                <th className="px-4 py-3">Expertise</th>
                                <th className="px-4 py-3">Students</th>
                                <th className="px-4 py-3">Sessions</th>
                                <th className="px-4 py-3">Rating</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Availability</th>
                                <th className="px-4 py-3"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((m: any) => (
                                <tr key={m.id} className="border-b hover:bg-gray-50 cursor-pointer">
                                    <td className="px-4 py-3"><input type="checkbox" checked={!!checked[m.id]} onChange={e => setChecked(c => ({ ...c, [m.id]: e.target.checked }))} /></td>
                                    <td className="px-4 py-3 flex items-center gap-3" onClick={() => setSelected(m)}>
                                        <Avatar name={m.name} size={32} />
                                        <div>
                                            <div className="font-medium">{m.name}</div>
                                            <div className="text-xs text-gray-400">{m.email}</div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-gray-600">{m.domain ?? '—'}</td>
                                    <td className="px-4 py-3 text-xs text-gray-600">—</td>
                                    <td className="px-4 py-3 text-xs text-gray-600">—</td>
                                    <td className="px-4 py-3 text-xs text-gray-600">—</td>
                                    <td className="px-4 py-3 text-xs text-gray-600 capitalize">{m.status}</td>
                                    <td className="px-4 py-3 text-xs text-gray-600">{m.services?.video ? 'Available' : 'Busy'}</td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <Button variant="ghost" size="sm" onClick={() => setSelected(m)}>View</Button>
                                            <Button variant="secondary" size="sm" onClick={() => setMentorStatus(m.id, { status: m.status === 'active' ? 'inactive' : 'active' })}>{m.status === 'active' ? 'Suspend' : 'Activate'}</Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Selected mentor drawer/modal */}
            {selected && (
                <div className="fixed inset-0 z-40 flex justify-end" onClick={e => { if (e.target === e.currentTarget) setSelected(undefined) }}>
                    <div className="absolute inset-0 bg-black/20" />
                    <div className="relative w-full max-w-md bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
                        <div className="p-5 border-b">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <Avatar name={selected.name} size={48} />
                                    <div>
                                        <h2 className="font-bold text-lg">{selected.name}</h2>
                                        <p className="text-sm text-gray-500">{selected.company}</p>
                                    </div>
                                </div>
                                <button onClick={() => setSelected(undefined)} className="text-gray-400">✕</button>
                            </div>
                        </div>
                        <div className="p-5 flex-1 space-y-4">
                            <p className="text-sm text-gray-600">Bio: {selected.notes ?? '—'}</p>
                            <div>
                                <div className="text-xs text-gray-500 uppercase mb-2">Skills</div>
                                <div className="flex gap-2 flex-wrap">{(selected.domain ? [selected.domain] : []).map((t: any) => <div key={t} className="text-xs px-2 py-1 bg-gray-100 rounded">{t}</div>)}</div>
                            </div>
                            <div>
                                <div className="text-xs text-gray-500 uppercase mb-2">Upcoming</div>
                                <div className="text-sm text-gray-600">—</div>
                            </div>
                            <div className="pt-3 border-t">
                                <div className="flex gap-2">
                                    <Button variant="primary" onClick={() => setMentorStatus(selected.id, { status: 'active' })}>Approve</Button>
                                    <Button variant="secondary" onClick={() => setMentorStatus(selected.id, { status: 'inactive' })}>Suspend</Button>
                                    <Button variant="ghost" onClick={() => setMentorStatus(selected.id, { status: 'blacklisted' })}>Deactivate</Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title={selected ? `Assign task — ${selected.name}` : 'Assign task'}>
                <div className="space-y-4">
                    <div>
                        <label className="label block mb-1 text-xs text-gray-500">Title</label>
                        <input className="input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                    </div>
                    <div>
                        <label className="label block mb-1 text-xs text-gray-500">Description</label>
                        <textarea className="input resize-none" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="label block mb-1 text-xs text-gray-500">Assign to</label>
                            <select className="input" value={form.assignedToId} onChange={e => setForm(f => ({ ...f, assignedToId: e.target.value }))}>
                                <option value="">Unassigned</option>
                                {assignableUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="label block mb-1 text-xs text-gray-500">Due</label>
                            <input className="input" type="datetime-local" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                        <Button variant="secondary" onClick={() => setAssignOpen(false)}>Cancel</Button>
                        <Button variant="primary" onClick={submitAssign}>Assign</Button>
                    </div>
                </div>
            </Modal>
        </div>
    )
}
