'use client'
import { useState, useEffect, useRef } from 'react'
import { Upload, Phone, Clock, Play, Pause, BarChart3, CheckCircle2, XCircle, Loader2, PhoneCall, Users, Calendar, ChevronDown, FileText, Trash2, ArrowUpDown } from 'lucide-react'

type Contact = { id: string; name: string; phone: string; email?: string; status: 'pending' | 'calling' | 'completed' | 'failed' | 'no-answer'; duration?: number; sentiment?: string; summary?: string }
type Campaign = { id: string; name: string; agent: string; contacts: Contact[]; status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed'; scheduledAt?: string; startedAt?: Date; completedAt?: Date; concurrency: number }

const MOCK_CONTACTS: Contact[] = [
  { id: '1', name: 'Sarah Johnson', phone: '+1 (555) 234-5678', email: 'sarah@example.com', status: 'completed', duration: 142, sentiment: 'Positive', summary: 'Interested in premium plan, requested callback Thursday' },
  { id: '2', name: 'Mike Chen', phone: '+1 (555) 345-6789', email: 'mike@example.com', status: 'completed', duration: 87, sentiment: 'Neutral', summary: 'Already has a provider, not interested at this time' },
  { id: '3', name: 'Lisa Park', phone: '+1 (555) 456-7890', email: 'lisa@example.com', status: 'calling', duration: undefined, sentiment: undefined },
  { id: '4', name: 'James Wilson', phone: '+1 (555) 567-8901', email: 'james@example.com', status: 'pending' },
  { id: '5', name: 'Emma Davis', phone: '+1 (555) 678-9012', email: 'emma@example.com', status: 'pending' },
  { id: '6', name: 'Robert Taylor', phone: '+1 (555) 789-0123', status: 'failed', duration: 12, sentiment: 'N/A', summary: 'Call dropped after 12s' },
  { id: '7', name: 'Amy Rodriguez', phone: '+1 (555) 890-1234', status: 'no-answer' },
  { id: '8', name: 'David Kim', phone: '+1 (555) 901-2345', status: 'pending' },
  { id: '9', name: 'Jessica Brown', phone: '+1 (555) 012-3456', status: 'completed', duration: 203, sentiment: 'Positive', summary: 'Booked demo for next week, very enthusiastic' },
  { id: '10', name: 'Chris Martinez', phone: '+1 (555) 123-4567', status: 'pending' },
]

const AGENTS = ['Dental Receptionist', 'Sales Outreach Agent', 'Appointment Reminder', 'Survey Agent']

export default function BatchCampaign() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([
    { id: '1', name: 'Q1 Lead Outreach', agent: 'Sales Outreach Agent', contacts: MOCK_CONTACTS, status: 'running', startedAt: new Date(Date.now() - 600000), concurrency: 3 },
  ])
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(campaigns[0])
  const [activeTab, setActiveTab] = useState<'contacts' | 'results' | 'settings'>('contacts')
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newAgent, setNewAgent] = useState(AGENTS[0])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const camp = selectedCampaign
  const completed = camp?.contacts.filter(c => c.status === 'completed').length || 0
  const failed = camp?.contacts.filter(c => c.status === 'failed').length || 0
  const noAnswer = camp?.contacts.filter(c => c.status === 'no-answer').length || 0
  const calling = camp?.contacts.filter(c => c.status === 'calling').length || 0
  const pending = camp?.contacts.filter(c => c.status === 'pending').length || 0
  const total = camp?.contacts.length || 0
  const progress = total ? Math.round(((completed + failed + noAnswer) / total) * 100) : 0

  // Simulate progress
  useEffect(() => {
    if (!camp || camp.status !== 'running') return
    const interval = setInterval(() => {
      setCampaigns(prev => prev.map(c => {
        if (c.id !== camp.id) return c
        const updated = { ...c, contacts: [...c.contacts] }
        const callingIdx = updated.contacts.findIndex(ct => ct.status === 'calling')
        if (callingIdx >= 0) {
          const outcomes: Contact['status'][] = ['completed', 'completed', 'completed', 'failed', 'no-answer']
          updated.contacts[callingIdx] = {
            ...updated.contacts[callingIdx],
            status: outcomes[Math.floor(Math.random() * outcomes.length)],
            duration: Math.floor(Math.random() * 200) + 20,
            sentiment: ['Positive', 'Neutral', 'Negative'][Math.floor(Math.random() * 3)],
            summary: 'Auto-generated call summary from AI agent.',
          }
        }
        const pendingIdx = updated.contacts.findIndex(ct => ct.status === 'pending')
        if (pendingIdx >= 0 && updated.contacts.filter(ct => ct.status === 'calling').length < c.concurrency) {
          updated.contacts[pendingIdx] = { ...updated.contacts[pendingIdx], status: 'calling' }
        }
        if (!updated.contacts.some(ct => ct.status === 'pending' || ct.status === 'calling')) {
          updated.status = 'completed'
          updated.completedAt = new Date()
        }
        return updated
      }))
      setSelectedCampaign(prev => {
        if (!prev) return prev
        return campaigns.find(c => c.id === prev.id) || prev
      })
    }, 3000)
    return () => clearInterval(interval)
  }, [camp?.id, camp?.status])

  useEffect(() => {
    if (selectedCampaign) {
      setSelectedCampaign(campaigns.find(c => c.id === selectedCampaign.id) || null)
    }
  }, [campaigns])

  const handleCSVUpload = () => {
    // Mock CSV upload
    if (newName) {
      const newCampaign: Campaign = {
        id: Date.now().toString(),
        name: newName,
        agent: newAgent,
        contacts: MOCK_CONTACTS.slice(0, 5).map((c, i) => ({ ...c, id: `new-${i}`, status: 'pending' as const, duration: undefined, sentiment: undefined, summary: undefined })),
        status: 'draft',
        concurrency: 3,
      }
      setCampaigns(prev => [...prev, newCampaign])
      setSelectedCampaign(newCampaign)
      setShowCreate(false)
      setNewName('')
    }
  }

  const statusIcon = (status: Contact['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-green-600" />
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />
      case 'calling': return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
      case 'no-answer': return <Phone className="w-4 h-4 text-amber-500" />
      default: return <Clock className="w-4 h-4 text-gray-400" />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gray-900 rounded-lg flex items-center justify-center">
              <PhoneCall className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-semibold">Batch & Campaign Calling</h1>
          </div>
          <button onClick={() => setShowCreate(true)} className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">
            + New Campaign
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6 flex gap-6">
        {/* Sidebar - Campaign List */}
        <div className="w-64 flex-shrink-0">
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="px-4 py-3 border-b border-gray-200">
              <h3 className="text-sm font-medium text-gray-500">Campaigns</h3>
            </div>
            <div className="divide-y divide-gray-100">
              {campaigns.map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCampaign(c)}
                  className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors ${selectedCampaign?.id === c.id ? 'bg-gray-50' : ''}`}
                >
                  <div className="text-sm font-medium truncate">{c.name}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                      c.status === 'running' ? 'bg-green-50 text-green-700' :
                      c.status === 'completed' ? 'bg-blue-50 text-blue-700' :
                      c.status === 'paused' ? 'bg-amber-50 text-amber-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>{c.status}</span>
                    <span className="text-xs text-gray-400">{c.contacts.length} contacts</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {!camp ? (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">
              Select a campaign or create a new one
            </div>
          ) : (
            <>
              {/* Stats */}
              <div className="grid grid-cols-5 gap-3 mb-6">
                {[
                  { label: 'Total', value: total, icon: Users, color: 'text-gray-600' },
                  { label: 'Completed', value: completed, icon: CheckCircle2, color: 'text-green-600' },
                  { label: 'In Progress', value: calling, icon: Loader2, color: 'text-blue-600' },
                  { label: 'Failed', value: failed + noAnswer, icon: XCircle, color: 'text-red-500' },
                  { label: 'Pending', value: pending, icon: Clock, color: 'text-gray-400' },
                ].map((s, i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-200 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                      <s.icon className={`w-3.5 h-3.5 ${s.color}`} />{s.label}
                    </div>
                    <div className="text-xl font-semibold">{s.value}</div>
                  </div>
                ))}
              </div>

              {/* Progress Bar */}
              <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Campaign Progress</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">{progress}%</span>
                    {camp.status === 'running' && (
                      <button onClick={() => setCampaigns(prev => prev.map(c => c.id === camp.id ? { ...c, status: 'paused' } : c))} className="text-xs border border-gray-300 px-2 py-1 rounded hover:bg-gray-50">
                        <Pause className="w-3 h-3 inline mr-1" />Pause
                      </button>
                    )}
                    {(camp.status === 'draft' || camp.status === 'paused') && (
                      <button onClick={() => setCampaigns(prev => prev.map(c => c.id === camp.id ? { ...c, status: 'running', startedAt: c.startedAt || new Date() } : c))} className="text-xs bg-gray-900 text-white px-2 py-1 rounded hover:bg-gray-800">
                        <Play className="w-3 h-3 inline mr-1" />
                        {camp.status === 'draft' ? 'Start' : 'Resume'}
                      </button>
                    )}
                  </div>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                  <div className="h-full rounded-full bg-gray-900 transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex gap-4 mt-2 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /> {completed} completed</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400" /> {failed} failed</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> {noAnswer} no answer</span>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1 w-fit">
                {(['contacts', 'results', 'settings'] as const).map(tab => (
                  <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 rounded-md text-sm font-medium capitalize transition-colors ${activeTab === tab ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                    {tab}
                  </button>
                ))}
              </div>

              {activeTab === 'contacts' && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Phone</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Duration</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Sentiment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {camp.contacts.map(c => (
                        <tr key={c.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">{statusIcon(c.status)}</td>
                          <td className="px-4 py-3 font-medium">{c.name}</td>
                          <td className="px-4 py-3 text-gray-500">{c.phone}</td>
                          <td className="px-4 py-3 text-gray-500">{c.duration ? `${Math.floor(c.duration / 60)}:${(c.duration % 60).toString().padStart(2, '0')}` : '—'}</td>
                          <td className="px-4 py-3">
                            {c.sentiment ? (
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                c.sentiment === 'Positive' ? 'bg-green-50 text-green-700' :
                                c.sentiment === 'Negative' ? 'bg-red-50 text-red-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>{c.sentiment}</span>
                            ) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'results' && (
                <div className="space-y-3">
                  {camp.contacts.filter(c => c.status === 'completed' && c.summary).map(c => (
                    <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                          <span className="font-medium text-sm">{c.name}</span>
                          <span className="text-xs text-gray-400">{c.phone}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          c.sentiment === 'Positive' ? 'bg-green-50 text-green-700' :
                          c.sentiment === 'Negative' ? 'bg-red-50 text-red-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>{c.sentiment}</span>
                      </div>
                      <p className="text-sm text-gray-600">{c.summary}</p>
                      <div className="text-xs text-gray-400 mt-2">Duration: {c.duration ? `${Math.floor(c.duration / 60)}:${(c.duration % 60).toString().padStart(2, '0')}` : '—'}</div>
                    </div>
                  ))}
                  {camp.contacts.filter(c => c.status === 'completed' && c.summary).length === 0 && (
                    <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400 text-sm">No results yet</div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
                  <div>
                    <label className="block text-sm font-medium mb-1">Campaign Name</label>
                    <input type="text" defaultValue={camp.name} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">AI Agent</label>
                    <select defaultValue={camp.agent} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900">
                      {AGENTS.map(a => <option key={a}>{a}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Concurrent Calls</label>
                    <input type="number" defaultValue={camp.concurrency} min={1} max={50} className="w-32 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Schedule</label>
                    <input type="datetime-local" className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Calling Hours</label>
                    <div className="flex items-center gap-2">
                      <input type="time" defaultValue="09:00" className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                      <span className="text-gray-400">to</span>
                      <input type="time" defaultValue="17:00" className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    </div>
                  </div>
                  <button className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800">Save Settings</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create Campaign Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setShowCreate(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold mb-4">New Campaign</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Campaign Name</label>
                <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g., February Lead Outreach" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">AI Agent</label>
                <select value={newAgent} onChange={e => setNewAgent(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900">
                  {AGENTS.map(a => <option key={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Upload Contacts (CSV)</label>
                <div
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${dragOver ? 'border-gray-900 bg-gray-50' : 'border-gray-300'}`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false) }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Drag & drop CSV file or click to browse</p>
                  <p className="text-xs text-gray-400 mt-1">Columns: name, phone, email (optional)</p>
                  <input ref={fileInputRef} type="file" accept=".csv" className="hidden" />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={handleCSVUpload} className="px-4 py-2 text-sm bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium">Create Campaign</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
