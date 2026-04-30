import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Descriptions, Tag, Spin, Button, Typography, Space, message } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { getLogById } from '../../api/system'
import type { SystemLog } from '../../types'

const { Title } = Typography

const actionColors: Record<string, string> = {
  '新增族员': 'green',
  '更新族员': 'blue',
  '删除族员': 'red',
  '创建备份': 'orange',
  '用户登录': 'purple',
  '用户注册': 'cyan',
}

export function LogDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [log, setLog] = useState<SystemLog | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    getLogById(Number(id))
      .then((response) => {
        setLog(response.data)
      })
      .catch(() => {
        message.error('获取日志详情失败')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [id])

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    )
  }

  if (!log) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
          日志不存在
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/system/logs')}
          >
            返回
          </Button>
          <Title level={4} style={{ margin: 0 }}>日志详情</Title>
        </Space>
      </div>
      <Descriptions bordered column={{ xs: 1, sm: 2 }}>
        <Descriptions.Item label="日志ID">{log.logId}</Descriptions.Item>
        <Descriptions.Item label="操作时间">
          {new Date(log.createTime).toLocaleString('zh-CN')}
        </Descriptions.Item>
        <Descriptions.Item label="操作用户">
          {log.username || <span style={{ color: '#999' }}>系统(用户ID: {log.userId})</span>}
        </Descriptions.Item>
        <Descriptions.Item label="用户ID">{log.userId}</Descriptions.Item>
        <Descriptions.Item label="操作类型">
          <Tag color={actionColors[log.action] || 'default'}>{log.action}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="操作目标">{log.target || '-'}</Descriptions.Item>
        <Descriptions.Item label="详细内容" span={2}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {log.detail || '-'}
          </pre>
        </Descriptions.Item>
      </Descriptions>
    </Card>
  )
}
