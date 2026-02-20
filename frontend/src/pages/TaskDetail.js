import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tasksAPI, documentsAPI, estimatesAPI, appointmentsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const TASK_STATUSES = ['new','in_review','awaiting_docs','in_progress','estimate_sent','estimate_approved','scheduled','completed','cancelled'];
const STATUS_LABELS = {
  new:'Нове', in_review:'На розгляді', awaiting_docs:'Очікує документи',
  in_progress:'В роботі', estimate_sent:'Кошторис надіслано', estimate_approved:'Кошторис схвалено',
  scheduled:'Заплановано', completed:'Завершено', cancelled:'Скасовано',
};

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isClient = user?.role === 'client';

  const [task, setTask] = useState(null);
  const [docs, setDocs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [estimate, setEstimate] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('info');

  // Staff form state
  const [staffUpdate, setStaffUpdate] = useState({ status: '', notes: '' });
  const [staffList, setStaffList] = useState([]);
  const [assignTo, setAssignTo] = useState('');

  // Estimate form (staff)
  const [estimateItems, setEstimateItems] = useState([{ name: '', quantity: 1, price: 0 }]);
  const [showEstimateForm, setShowEstimateForm] = useState(false);

  // Client estimate response
  const [estimateComment, setEstimateComment] = useState('');

  // Document upload
  const fileRef = useRef();
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploading, setUploading] = useState(false);

  // Message
  const [msgText, setMsgText] = useState('');
  const msgEndRef = useRef();

  useEffect(() => {
    loadAll();
  }, [id]);

  async function loadAll() {
    setLoading(true);
    try {
      const [t, d, m, e, a] = await Promise.all([
        tasksAPI.getOne(id),
        documentsAPI.getByTask(id),
        tasksAPI.getMessages(id),
        estimatesAPI.getByTask(id),
        appointmentsAPI.getAll(),
      ]);
      setTask(t.data);
      setDocs(d.data);
      setMessages(m.data);
      setEstimate(e.data);
      setAppointments(a.data.filter(ap => ap.task_id === id));
      setStaffUpdate({ status: t.data.status, notes: t.data.notes || '' });
      setAssignTo(t.data.assigned_to || '');
      if (!isClient) {
        const s = await tasksAPI.getStaff();
        setStaffList(s.data);
      }
    } catch {
      navigate('/tasks');
    } finally {
      setLoading(false);
    }
  }

  async function handleStaffUpdate(e) {
    e.preventDefault();
    await tasksAPI.update(id, { status: staffUpdate.status, notes: staffUpdate.notes, assigned_to: assignTo || null });
    await loadAll();
  }

  async function handleUpload() {
    const file = fileRef.current?.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('description', uploadDesc);
    await documentsAPI.upload(id, fd);
    fileRef.current.value = '';
    setUploadDesc('');
    const d = await documentsAPI.getByTask(id);
    setDocs(d.data);
    setUploading(false);
  }

  async function handleDownload(doc) {
    const res = await documentsAPI.download(doc.id);
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.original_name;
    a.click();
  }

  async function handleDeleteDoc(docId) {
    if (!window.confirm('Видалити документ?')) return;
    await documentsAPI.delete(docId);
    const d = await documentsAPI.getByTask(id);
    setDocs(d.data);
  }

  async function handleSendMessage() {
    if (!msgText.trim()) return;
    await tasksAPI.sendMessage(id, msgText);
    setMsgText('');
    const m = await tasksAPI.getMessages(id);
    setMessages(m.data);
    setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }

  async function handleEstimateSubmit() {
    const items = estimateItems.filter(i => i.name);
    const total = items.reduce((s, i) => s + i.quantity * i.price, 0);
    await estimatesAPI.create(id, { items, total_amount: total });
    const e = await estimatesAPI.getByTask(id);
    setEstimate(e.data);
    setShowEstimateForm(false);
    const t = await tasksAPI.getOne(id);
    setTask(t.data);
  }

  async function handleEstimateRespond(action) {
    await estimatesAPI.respond(id, action, estimateComment);
    const [e, t] = await Promise.all([estimatesAPI.getByTask(id), tasksAPI.getOne(id)]);
    setEstimate(e.data);
    setTask(t.data);
  }

  const totalEstimate = estimate?.items?.reduce((s, i) => s + i.quantity * i.price, 0) || 0;

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Завантаження...</div>;
  if (!task) return null;

  const tabs = [
    { key: 'info', label: 'Інформація', icon: 'ℹ️' },
    { key: 'docs', label: `Документи (${docs.length})`, icon: '📁' },
    { key: 'estimate', label: 'Кошторис', icon: '💰' },
    { key: 'schedule', label: 'Запис', icon: '📅' },
    { key: 'chat', label: `Чат (${messages.length})`, icon: '💬' },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <button onClick={() => navigate('/tasks')} className="text-blue-600 hover:text-blue-800 text-sm mb-3">
          ← Назад до списку
        </button>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{task.title}</h1>
            <div className="text-sm text-gray-500 mt-1">
              {task.service_type} · Створено {new Date(task.created_at).toLocaleDateString('uk-UA')}
              {task.client_name && !isClient && ` · ${task.client_name}`}
            </div>
          </div>
          <StatusBadge status={task.status} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              tab === t.key ? 'bg-blue-900 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* INFO TAB */}
      {tab === 'info' && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 className="font-semibold text-gray-900 mb-3">Деталі завдання</h2>
            <div className="space-y-3 text-sm">
              <div><span className="text-gray-500">Послуга:</span> <span className="font-medium">{task.service_type}</span></div>
              <div><span className="text-gray-500">Пріоритет:</span> <span className={`font-medium ${task.priority === 'high' ? 'text-red-600' : ''}`}>
                {task.priority === 'high' ? '🔴 Терміново' : task.priority === 'low' ? 'Не терміново' : 'Звичайний'}
              </span></div>
              {task.staff_name && (
                <div><span className="text-gray-500">Юрист:</span> <span className="font-medium">{task.staff_name}</span></div>
              )}
              {!isClient && (
                <>
                  <div><span className="text-gray-500">Клієнт:</span> <span className="font-medium">{task.client_name}</span></div>
                  <div><span className="text-gray-500">Email:</span> {task.client_email}</div>
                  {task.client_phone && <div><span className="text-gray-500">Телефон:</span> {task.client_phone}</div>}
                </>
              )}
              {task.description && (
                <div>
                  <div className="text-gray-500 mb-1">Опис:</div>
                  <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">{task.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Staff update panel */}
          {!isClient && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-900 mb-3">Управління завданням</h2>
              <form onSubmit={handleStaffUpdate} className="space-y-3">
                <div>
                  <label className="text-sm text-gray-600 mb-1 block">Статус</label>
                  <select
                    value={staffUpdate.status}
                    onChange={e => setStaffUpdate({...staffUpdate, status: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {TASK_STATUSES.map(s => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-gray-600 mb-1 block">Призначити юристу</label>
                  <select
                    value={assignTo}
                    onChange={e => setAssignTo(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">— Не призначено —</option>
                    {staffList.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-gray-600 mb-1 block">Внутрішні нотатки</label>
                  <textarea
                    value={staffUpdate.notes}
                    onChange={e => setStaffUpdate({...staffUpdate, notes: e.target.value})}
                    rows={3}
                    placeholder="Нотатки для юристів..."
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>
                <button type="submit" className="w-full bg-blue-900 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
                  Оновити статус
                </button>
              </form>
            </div>
          )}

          {/* Client: staff notes */}
          {isClient && task.notes && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-900 mb-3">Повідомлення від юриста</h2>
              <p className="text-gray-700 text-sm">{task.notes}</p>
            </div>
          )}
        </div>
      )}

      {/* DOCS TAB */}
      {tab === 'docs' && (
        <div className="space-y-4">
          {/* Upload form */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 className="font-semibold text-gray-900 mb-3">
              {isClient ? 'Завантажити документи' : 'Додати документ'}
            </h2>
            <p className="text-xs text-gray-500 mb-3">
              Допустимі формати: PDF, DOC, DOCX, JPG, PNG, XLS, XLSX · Максимум 20 МБ
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={uploadDesc}
                onChange={e => setUploadDesc(e.target.value)}
                placeholder="Опис документа (необов'язково)"
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xls,.xlsx"
                className="text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 disabled:bg-blue-400"
              >
                {uploading ? 'Завантаження...' : 'Завантажити'}
              </button>
            </div>
          </div>

          {/* Document list */}
          {docs.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
              <div className="text-3xl mb-2">📁</div>
              <p>Документів поки немає</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y">
              {docs.map(doc => {
                const isImg = ['jpg','jpeg','png'].some(e => doc.original_name.toLowerCase().endsWith(e));
                const icons = { pdf: '📄', doc: '📝', docx: '📝', xls: '📊', xlsx: '📊' };
                const ext = doc.original_name.split('.').pop().toLowerCase();
                return (
                  <div key={doc.id} className="flex items-center justify-between px-5 py-3">
                    <div className="flex items-center space-x-3 min-w-0">
                      <span className="text-2xl">{isImg ? '🖼️' : (icons[ext] || '📄')}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">{doc.original_name}</div>
                        <div className="text-xs text-gray-500">
                          {doc.uploader_name} · {new Date(doc.created_at).toLocaleDateString('uk-UA')}
                          {doc.description && ` · ${doc.description}`}
                          <span className={`ml-2 px-1.5 py-0.5 rounded text-xs ${
                            doc.doc_type === 'prepared_document' ? 'bg-green-100 text-green-700' :
                            doc.doc_type === 'staff_document' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-600'
                          }`}>
                            {doc.doc_type === 'prepared_document' ? 'Готовий документ' :
                             doc.doc_type === 'staff_document' ? 'Від юриста' : 'Від клієнта'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <button
                        onClick={() => handleDownload(doc)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        ↓ Скачати
                      </button>
                      {(doc.uploaded_by === user.id || !isClient) && (
                        <button onClick={() => handleDeleteDoc(doc.id)} className="text-red-400 hover:text-red-600 text-sm">
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ESTIMATE TAB */}
      {tab === 'estimate' && (
        <div className="space-y-4">
          {!isClient && (
            <button
              onClick={() => setShowEstimateForm(!showEstimateForm)}
              className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800"
            >
              {estimate ? '✏️ Редагувати кошторис' : '+ Створити кошторис'}
            </button>
          )}

          {/* Staff estimate form */}
          {!isClient && showEstimateForm && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-900 mb-4">Кошторис</h2>
              {estimateItems.map((item, idx) => (
                <div key={idx} className="flex gap-2 mb-2 items-center">
                  <input
                    type="text"
                    placeholder="Послуга / позиція"
                    value={item.name}
                    onChange={e => {
                      const upd = [...estimateItems];
                      upd[idx].name = e.target.value;
                      setEstimateItems(upd);
                    }}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="К-сть"
                    value={item.quantity}
                    onChange={e => {
                      const upd = [...estimateItems];
                      upd[idx].quantity = Number(e.target.value);
                      setEstimateItems(upd);
                    }}
                    className="w-16 border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Ціна"
                    value={item.price}
                    onChange={e => {
                      const upd = [...estimateItems];
                      upd[idx].price = Number(e.target.value);
                      setEstimateItems(upd);
                    }}
                    className="w-24 border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => setEstimateItems(estimateItems.filter((_, i) => i !== idx))}
                    className="text-red-400 hover:text-red-600"
                  >✕</button>
                </div>
              ))}
              <button
                onClick={() => setEstimateItems([...estimateItems, { name: '', quantity: 1, price: 0 }])}
                className="text-blue-600 text-sm hover:text-blue-800 mb-4"
              >
                + Додати позицію
              </button>
              <div className="flex items-center justify-between pt-3 border-t">
                <div className="font-semibold">
                  Разом: {estimateItems.reduce((s, i) => s + i.quantity * i.price, 0).toLocaleString('uk-UA')} грн
                </div>
                <button
                  onClick={handleEstimateSubmit}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700"
                >
                  Надіслати клієнту
                </button>
              </div>
            </div>
          )}

          {/* Show estimate */}
          {estimate ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-900">Кошторис</h2>
                <StatusBadge status={estimate.status} />
              </div>
              <table className="w-full text-sm mb-4">
                <thead>
                  <tr className="text-gray-500 border-b">
                    <th className="text-left pb-2">Позиція</th>
                    <th className="text-right pb-2">К-сть</th>
                    <th className="text-right pb-2">Ціна</th>
                    <th className="text-right pb-2">Сума</th>
                  </tr>
                </thead>
                <tbody>
                  {estimate.items.map((item, idx) => (
                    <tr key={idx} className="border-b border-gray-50">
                      <td className="py-2">{item.name}</td>
                      <td className="py-2 text-right">{item.quantity}</td>
                      <td className="py-2 text-right">{Number(item.price).toLocaleString('uk-UA')}</td>
                      <td className="py-2 text-right font-medium">{(item.quantity * item.price).toLocaleString('uk-UA')}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="pt-3 font-bold">Всього</td>
                    <td className="pt-3 text-right font-bold text-lg">
                      {estimate.total_amount.toLocaleString('uk-UA')} грн
                    </td>
                  </tr>
                </tfoot>
              </table>

              {estimate.client_comment && (
                <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600 mb-4">
                  <span className="font-medium">Коментар клієнта: </span>{estimate.client_comment}
                </div>
              )}

              {/* Client can approve/reject if estimate is sent */}
              {isClient && estimate.status === 'sent' && (
                <div className="border-t pt-4">
                  <p className="text-sm text-gray-600 mb-3">Ваш відгук на кошторис:</p>
                  <textarea
                    value={estimateComment}
                    onChange={e => setEstimateComment(e.target.value)}
                    rows={2}
                    placeholder="Коментар (необов'язково)"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleEstimateRespond('approved')}
                      className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700"
                    >
                      ✓ Погодити кошторис
                    </button>
                    <button
                      onClick={() => handleEstimateRespond('rejected')}
                      className="flex-1 bg-red-100 text-red-700 py-2 rounded-lg text-sm font-medium hover:bg-red-200"
                    >
                      ✕ Відхилити
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
              <div className="text-3xl mb-2">💰</div>
              <p>{isClient ? 'Кошторис ще не надіслано' : 'Кошторис не створено'}</p>
            </div>
          )}
        </div>
      )}

      {/* SCHEDULE TAB */}
      {tab === 'schedule' && (
        <ScheduleTab taskId={id} isClient={isClient} appointments={appointments} onBooked={loadAll} />
      )}

      {/* CHAT TAB */}
      {tab === 'chat' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col" style={{ height: '500px' }}>
          <div className="px-5 py-3 border-b font-semibold text-gray-900">💬 Переписка</div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center text-gray-400 mt-10">Повідомлень поки немає</div>
            )}
            {messages.map(msg => {
              const isMe = msg.sender_id === user.id;
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs sm:max-w-md rounded-2xl px-4 py-2.5 ${
                    isMe ? 'bg-blue-900 text-white rounded-br-sm' : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                  }`}>
                    <div className={`text-xs mb-1 ${isMe ? 'text-blue-300' : 'text-gray-500'}`}>
                      {msg.sender_name} · {new Date(msg.created_at).toLocaleTimeString('uk-UA', {hour:'2-digit',minute:'2-digit'})}
                    </div>
                    <div className="text-sm">{msg.content}</div>
                  </div>
                </div>
              );
            })}
            <div ref={msgEndRef} />
          </div>
          <div className="border-t p-3 flex gap-2">
            <input
              type="text"
              value={msgText}
              onChange={e => setMsgText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
              placeholder="Введіть повідомлення..."
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSendMessage}
              className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800"
            >
              Надіслати
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ScheduleTab({ taskId, isClient, appointments, onBooked }) {
  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [booked, setBooked] = useState(false);

  // Generate next 14 weekdays
  const dates = [];
  const d = new Date();
  while (dates.length < 14) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      dates.push(d.toISOString().split('T')[0]);
    }
  }

  useEffect(() => {
    if (!selectedDate) return;
    appointmentsAPI.getSlots(selectedDate).then(r => setSlots(r.data));
  }, [selectedDate]);

  async function handleBook() {
    if (!selectedSlot) return;
    setLoading(true);
    try {
      await appointmentsAPI.book({ task_id: taskId, slot_id: selectedSlot, notes });
      setBooked(true);
      onBooked();
    } finally {
      setLoading(false);
    }
  }

  const existingAppt = appointments.find(a => a.status !== 'cancelled');

  return (
    <div className="space-y-4">
      {existingAppt && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <div className="font-semibold text-green-800 mb-1">✅ Запис підтверджено</div>
          <div className="text-sm text-green-700">
            {new Date(existingAppt.scheduled_at).toLocaleString('uk-UA', {
              weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit'
            })}
          </div>
          <StatusBadge status={existingAppt.status} />
        </div>
      )}

      {isClient && !existingAppt && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Вибрати час для оформлення</h2>

          <div className="mb-4">
            <label className="text-sm text-gray-600 block mb-2">Оберіть дату</label>
            <div className="flex flex-wrap gap-2">
              {dates.map(date => {
                const d = new Date(date + 'T00:00:00');
                return (
                  <button
                    key={date}
                    onClick={() => { setSelectedDate(date); setSelectedSlot(''); }}
                    className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedDate === date
                        ? 'bg-blue-900 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <div className="font-medium">{d.toLocaleDateString('uk-UA', { weekday: 'short' })}</div>
                    <div className="text-xs">{d.toLocaleDateString('uk-UA', { day: '2-digit', month: 'short' })}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedDate && (
            <div className="mb-4">
              <label className="text-sm text-gray-600 block mb-2">Доступний час</label>
              {slots.length === 0 ? (
                <p className="text-gray-400 text-sm">Немає вільних слотів на цей день</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {slots.map(slot => (
                    <button
                      key={slot.id}
                      onClick={() => setSelectedSlot(slot.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        selectedSlot === slot.id
                          ? 'bg-blue-900 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mb-4">
            <label className="text-sm text-gray-600 block mb-2">Примітка до запису</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              placeholder="Будь-яка додаткова інформація..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <button
            disabled={!selectedSlot || loading}
            onClick={handleBook}
            className="w-full bg-blue-900 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:bg-blue-300 transition-colors"
          >
            {loading ? 'Запис...' : '📅 Записатись'}
          </button>
        </div>
      )}

      {!isClient && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y">
          <div className="px-5 py-3 font-semibold text-gray-900">Записи клієнта</div>
          {appointments.length === 0 ? (
            <div className="px-5 py-8 text-center text-gray-400">Записів немає</div>
          ) : (
            appointments.map(a => (
              <div key={a.id} className="px-5 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">
                      {new Date(a.scheduled_at).toLocaleString('uk-UA', {
                        weekday:'long', day:'2-digit', month:'long', hour:'2-digit', minute:'2-digit'
                      })}
                    </div>
                    {a.notes && <div className="text-xs text-gray-500 mt-0.5">{a.notes}</div>}
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
