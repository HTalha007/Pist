import React from 'react';
import { Card } from './Card';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  widthClass?: string;
  render: (row: T) => React.ReactNode;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  expandedRowId?: string | null;
  renderExpanded?: (row: T) => React.ReactNode;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

export function Table<T>({
  columns,
  rows,
  rowKey,
  expandedRowId,
  renderExpanded,
  onRowClick,
  emptyMessage = 'Gösterilecek kayıt bulunamadı.',
}: TableProps<T>) {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr
              style={{
                borderBottom: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`h-10 px-4 text-[12px] font-medium whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  } ${col.widthClass || ''}`}
                  style={{ color: 'var(--text-muted)' }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-10 px-4 text-center text-[13px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const key = rowKey(row);
                const isExpanded = expandedRowId === key;
                return (
                  <React.Fragment key={key}>
                    <tr
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`h-[44px] transition-colors ${
                        onRowClick ? 'cursor-pointer hover:bg-hoverbg' : ''
                      }`}
                      style={{
                        borderBottom: '1px solid var(--border-default)',
                        backgroundColor: isExpanded ? 'var(--bg-page)' : 'var(--bg-surface)',
                      }}
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-4 py-2.5 text-[13px] ${
                            col.align === 'right' ? 'text-right' : 'text-left'
                          }`}
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                    {isExpanded && renderExpanded && (
                      <tr
                        style={{
                          borderBottom: '1px solid var(--border-default)',
                          backgroundColor: 'var(--bg-page)',
                        }}
                      >
                        <td colSpan={columns.length} className="px-4 py-3.5">
                          {renderExpanded(row)}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
