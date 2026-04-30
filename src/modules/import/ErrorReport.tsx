import { Alert, Table, Typography } from 'antd'
import type { ParsedError } from '../../api/import'

const { Text } = Typography

interface ErrorReportProps {
  errors: ParsedError[]
}

export function ErrorReport({ errors }: ErrorReportProps) {
  if (errors.length === 0) return null

  const columns = [
    {
      title: '行号',
      dataIndex: 'line',
      key: 'line',
      width: 80,
      render: (line: number) => <Text code>{line}</Text>,
    },
    {
      title: '原文',
      dataIndex: 'content',
      key: 'content',
      width: 300,
      ellipsis: true,
      render: (content: string) => (
        <Text style={{ color: '#cf1322', fontFamily: 'monospace' }}>{content || '(空)'}</Text>
      ),
    },
    {
      title: '错误原因',
      dataIndex: 'error',
      key: 'error',
      render: (error: string) => <Text type="danger">{error}</Text>,
    },
  ]

  return (
    <div style={{ marginTop: 16 }}>
      <Alert
        message={`解析/导入过程中发现 ${errors.length} 条错误记录`}
        type="error"
        showIcon
        style={{ marginBottom: 12 }}
      />
      <Table
        dataSource={errors}
        columns={columns}
        rowKey={(record, index) => `${record.line}-${index}`}
        pagination={false}
        size="small"
        bordered
        rowClassName={() => 'error-row'}
      />
    </div>
  )
}
