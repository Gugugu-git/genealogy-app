import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Card, Input, Select, DatePicker, Space, Tag, Button, Typography, message } from 'antd'
import { SearchOutlined, ReloadOutlined, EyeOutlined } from '@ant-design/icons'
import { getLogs } from '../../api/system'
import type { SystemLog, LogQuery } from '../../types'
import dayjs from 'dayjs'

const { Title } = Typography
const { RangePicker } = DatePicker

const actionColors: Record<string, string> = {
  '新增族员': 'green',
  '更新族员': 'blue',
  '删除族员': 'red',
  '创建备份': 'orange',
  '用户登录': 'purple',
  '用户注册': 'cyan',
}

export function LogManagePage() {
  const navigate = useNavigate()
  const [logs, setLogs] = useState<SystemLog[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [searchUsername, setSearchUsername] = useState('')
  const [searchAction, setSearchAction] = useState<string | undefined>(undefined)
  const [dateRange, setDateRange] = useState<[string, string] | null>(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const query: LogQuery = { page, pageSize }
      if (searchUsername) {
        query.userId = Number(searchUsername)
      }
      if (searchAction) {
        query.action = searchAction
      }
      if (dateRange) {
        query.startDate = dateRange[0]
        query.endDate = dateRange[1]
      }
      const response = await getLogs(query)
      setLogs(response.data.list)
      setTotal(response.data.total)
    } catch {
      message.error('获取日志列表失败')
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, searchUsername, searchAction, dateRange])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleSearch = () => {
    setPage(1)
  }

  const handleReset = () => {
    setSearchUsername('')
    setSearchAction(undefined)
    setDateRange(null)
    setPage(1)
    setPageSize(10)
  }

  const handlePageChange = (newPage: number, newPageSize: number) => {
    if (newPageSize !== pageSize) {
      setPageSize(newPageSize)
      setPage(1)
    } else {
      setPage(newPage)
    }
  }

  const columns = [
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
      render: (username: string | undefined, record: SystemLog) =>
        username || <span style={{ color: '#999' }}>系统(用户ID: {record.userId})</span>,
    },
    {
      title: '操作类型',
      dataIndex: 'action',
      key: 'action',
      width: 120,
      render: (action: string) => (
        <Tag color={actionColors[action] || 'default'}>{action}</Tag>
      ),
    },
    {
      title: '目标',
      dataIndex: 'target',
      key: 'target',
      width: 200,
      ellipsis: true,
    },
    {
      title: '详情',
      dataIndex: 'detail',
      key: 'detail',
      ellipsis: true,
    },
    {
      title: '操作',
      key: 'actionCol',
      width: 80,
      render: (_: unknown, record: SystemLog) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/system/logs/${record.logId}`)}
        >
          查看
        </Button>
      ),
    },
  ]

  return (
    <Card>
      <Space style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Title level={4} style={{ margin: 0 }}>操作日志</Title>
      </Space>
      <Space style={{ marginBottom: 16 }} wrap>
        <Input
          placeholder="用户ID"
          value={searchUsername}
          onChange={(e) => setSearchUsername(e.target.value)}
          style={{ width: 120 }}
          allowClear
        />
        <Select
          placeholder="操作类型"
          value={searchAction}
          onChange={(value) => setSearchAction(value)}
          style={{ width: 140 }}
          allowClear
          options={[
            { label: '新增族员', value: '新增族员' },
            { label: '更新族员', value: '更新族员' },
            { label: '删除族员', value: '删除族员' },
            { label: '创建备份', value: '创建备份' },
            { label: '用户登录', value: '用户登录' },
            { label: '用户注册', value: '用户注册' },
          ]}
        />
        <RangePicker
          value={dateRange ? [dayjs(dateRange[0]), dayjs(dateRange[1])] : null}
          onChange={(dates) => {
            if (dates && dates[0] && dates[1]) {
              setDateRange([
                dates[0].format('YYYY-MM-DD'),
                dates[1].format('YYYY-MM-DD'),
              ])
            } else {
              setDateRange(null)
            }
          }}
        />
        <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
          搜索
        </Button>
        <Button icon={<ReloadOutlined />} onClick={handleReset}>
          重置
        </Button>
      </Space>
      <Table
        columns={columns}
        dataSource={logs}
        rowKey="logId"
        loading={loading}
        pagination={{
          current: page,
          pageSize: pageSize,
          total,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (t: number) => `共 ${t} 条`,
          onChange: handlePageChange,
        }}
      />
    </Card>
  )
}
