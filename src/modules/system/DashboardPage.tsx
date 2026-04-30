import { useEffect, useState } from 'react'
import { Card, Col, Row, Statistic, Table, Typography, Spin, message } from 'antd'
import {
  TeamOutlined,
  ApartmentOutlined,
  UserOutlined,
  FileTextOutlined,
} from '@ant-design/icons'
import { getStats } from '../../api/system'
import type { DashboardStats } from '../../types'

const { Title } = Typography

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchStats = async () => {
    setLoading(true)
    try {
      const response = await getStats()
      setStats(response.data)
    } catch {
      message.error('获取统计数据失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  if (loading && !stats) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    )
  }

  const recentColumns = [
    {
      title: '操作时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 180,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '用户',
      dataIndex: 'username',
      key: 'username',
      width: 120,
    },
    {
      title: '操作类型',
      dataIndex: 'action',
      key: 'action',
      width: 120,
    },
    {
      title: '目标',
      dataIndex: 'target',
      key: 'target',
      ellipsis: true,
    },
    {
      title: '详情',
      dataIndex: 'detail',
      key: 'detail',
      ellipsis: true,
    },
  ]

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>系统概览</Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="总族员数"
              value={stats?.totalMembers ?? 0}
              prefix={<TeamOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="总世系数"
              value={stats?.totalGenerations ?? 0}
              prefix={<ApartmentOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="总用户数"
              value={stats?.totalUsers ?? 0}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="今日操作数"
              value={stats?.todayLogs ?? 0}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
      </Row>
      <Card title="最近操作" style={{ marginTop: 24 }}>
        <Table
          columns={recentColumns}
          dataSource={stats?.recentLogs ?? []}
          rowKey="logId"
          pagination={false}
          loading={loading}
          size="small"
        />
      </Card>
    </div>
  )
}
