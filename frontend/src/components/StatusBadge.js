import React from 'react';

const statusConfig = {
  new:               { label: 'Нове',              color: 'bg-gray-100 text-gray-700' },
  in_review:         { label: 'На розгляді',        color: 'bg-blue-100 text-blue-700' },
  awaiting_docs:     { label: 'Очікує документи',   color: 'bg-yellow-100 text-yellow-700' },
  in_progress:       { label: 'В роботі',           color: 'bg-indigo-100 text-indigo-700' },
  estimate_sent:     { label: 'Кошторис надіслано', color: 'bg-purple-100 text-purple-700' },
  estimate_approved: { label: 'Кошторис схвалено',  color: 'bg-teal-100 text-teal-700' },
  scheduled:         { label: 'Заплановано',        color: 'bg-orange-100 text-orange-700' },
  completed:         { label: 'Завершено',          color: 'bg-green-100 text-green-700' },
  cancelled:         { label: 'Скасовано',          color: 'bg-red-100 text-red-700' },
  // estimate statuses
  draft:    { label: 'Чернетка',  color: 'bg-gray-100 text-gray-600' },
  sent:     { label: 'Надіслано', color: 'bg-blue-100 text-blue-700' },
  approved: { label: 'Схвалено',  color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Відхилено', color: 'bg-red-100 text-red-700' },
  revised:  { label: 'Переглянуто', color: 'bg-yellow-100 text-yellow-700' },
  // appointment
  pending:   { label: 'Очікує',     color: 'bg-yellow-100 text-yellow-700' },
  confirmed: { label: 'Підтверджено', color: 'bg-green-100 text-green-700' },
};

export default function StatusBadge({ status }) {
  const cfg = statusConfig[status] || { label: status, color: 'bg-gray-100 text-gray-600' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}
