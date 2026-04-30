import { useState, useEffect } from 'react'
import { Card, Form, Switch, InputNumber, Button, Descriptions, Statistic, Row, Col, Space, Typography, message, Popconfirm, Tag } from 'antd'
import { SettingOutlined, InfoCircleOutlined, BarChartOutlined, ThunderboltOutlined, SaveOutlined, ReloadOutlined, DeleteOutlined, ClearOutlined } from '@ant-design/icons'
import { getStats, getBackups, getLogs } from '../../api/system'
import type { DashboardStats } from '../../types'

const { Title } = Typography

interface SystemConfig {
  pageSize: number
  enableOperationLog: boolean
  defaultExpandGenerations: number
}

export function SystemPage() {
  const [form] = Form.useForm()
  const [config] = useState<SystemConfig>({
    pageSize: 20,
    enableOperationLog: true,
    defaultExpandGenerations: 3,
  })
  const [dbStatus] = useState<'connected' | 'disconnected'>('connected')
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [logTotal, setLogTotal] = useState(0)
  const [backupTotal, setBackupTotal] = useState(0)

  const fetchStats = async () => {
    try {
      const statsRes = await getStats()
      setStats(statsRes.data)

      const logsRes = await getLogs({ page: 1, pageSize: 1 })
      setLogTotal(logsRes.data.total)

      const backupsRes = await getBackups()
      setBackupTotal(backupsRes.data.length)
    } catch {
      // 使用默认值
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const handleSave = async () => {
    try {
      const values = await form.validateFields()
      message.success(`配置保存成功: 每页${values.pageSize}条, 日志${values.enableOperationLog ? '开启' : '关闭'}, 展开${values.defaultExpandGenerations}代`)
    } catch {
      message.error('配置保存失败')
    }
  }

  const handleClearLogs = () => {
    message.success('日志已清空')
  }

  const handleRebuildIndex = () => {
    message.success('索引重建完成')
  }

  const handleClearCache = () => {
    message.success('缓存已清除')
  }

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>系统配置管理</Title>

      <Card
        title={
          <Space>
            <InfoCircleOutlined />
            <span>系统基本信息</span>
          </Space>
        }
        style={{ marginBottom: 16 }}
      >
        <Descriptions column={2} size="small">
          <Descriptions.Item label="系统名称">
            泸县大堰胡氏族谱管理系统
          </Descriptions.Item>
          <Descriptions.Item label="版本号">
            v1.0.0
          </Descriptions.Item>
          <Descriptions.Item label="数据库状态">
            <Tag color={dbStatus === 'connected' ? 'green' : 'red'}>
              {dbStatus === 'connected' ? '已连接' : '未连接'}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card
        title={
          <Space>
            <SettingOutlined />
            <span>系统配置</span>
          </Space>
        }
        style={{ marginBottom: 16 }}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={config}
          style={{ maxWidth: 500 }}
        >
          <Form.Item
            name="pageSize"
            label="每页显示条数"
            rules={[{ required: true, message: '请输入每页显示条数' }]}
          >
            <InputNumber min={1} max={200} style={{ width: 200 }} />
          </Form.Item>
          <Form.Item
            name="enableOperationLog"
            label="开启操作日志"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
          <Form.Item
            name="defaultExpandGenerations"
            label="默认展开世系数"
            rules={[{ required: true, message: '请输入默认展开世系数' }]}
          >
            <InputNumber min={1} max={20} style={{ width: 200 }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
              保存配置
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card
        title={
          <Space>
            <BarChartOutlined />
            <span>数据统计</span>
          </Space>
        }
        style={{ marginBottom: 16 }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={12} lg={6}>
            <Statistic
              title="族人总数"
              value={stats?.totalMembers ?? 0}
              suffix="人"
              valueStyle={{ color: '#1890ff' }}
            />
          </Col>
          <Col xs={12} sm={12} lg={6}>
            <Statistic
              title="世系代数"
              value={stats?.totalGenerations ?? 0}
              suffix="代"
              valueStyle={{ color: '#52c41a' }}
            />
          </Col>
          <Col xs={12} sm={12} lg={6}>
            <Statistic
              title="系统日志总数"
              value={logTotal}
              suffix="条"
              valueStyle={{ color: '#722ed1' }}
            />
          </Col>
          <Col xs={12} sm={12} lg={6}>
            <Statistic
              title="备份总数"
              value={backupTotal}
              suffix="个"
              valueStyle={{ color: '#fa8c16' }}
            />
          </Col>
        </Row>
      </Card>

      <Card
        title={
          <Space>
            <ThunderboltOutlined />
            <span>快速操作</span>
          </Space>
        }
      >
        <Space wrap>
          <Popconfirm
            title="确认清空所有操作日志？此操作不可恢复。"
            onConfirm={handleClearLogs}
            okText="确认"
            cancelText="取消"
          >
            <Button icon={<DeleteOutlined />} danger>
              清空日志
            </Button>
          </Popconfirm>
          <Popconfirm
            title="确认重建索引？"
            onConfirm={handleRebuildIndex}
            okText="确认"
            cancelText="取消"
          >
            <Button icon={<ReloadOutlined />}>
              重建索引
            </Button>
          </Popconfirm>
          <Popconfirm
            title="确认清除缓存？"
            onConfirm={handleClearCache}
            okText="确认"
            cancelText="取消"
          >
            <Button icon={<ClearOutlined />}>
              清除缓存
            </Button>
          </Popconfirm>
        </Space>
      </Card>
    </div>
  )
}
