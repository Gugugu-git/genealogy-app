import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Card, Button, Space, Input, Select, Popconfirm, message, Tag, Typography, Dropdown, Modal, Upload, Statistic, Row, Col } from 'antd'
import type { MenuProps } from 'antd'
import type { UploadProps } from 'antd/es/upload'
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, EyeOutlined, DownloadOutlined, UploadOutlined, InboxOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { getMembers, deleteMember, exportMembers, importMembers } from '../../api/member'
import type { ImportMembersResult } from '../../api/member'
import type { MemberInfo } from '../../types'

const { Title } = Typography

export function MemberListPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<MemberInfo[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [keyword, setKeyword] = useState('')
  const [generation, setGeneration] = useState<number | undefined>()
  const [gender, setGender] = useState<string | undefined>()
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<ImportMembersResult | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getMembers({ keyword: keyword || undefined, generation, gender, page, pageSize })
      setData(res.data.data.list)
      setTotal(res.data.data.total)
    } catch {
      message.error('获取成员列表失败')
    } finally {
      setLoading(false)
    }
  }, [keyword, generation, gender, page, pageSize])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleDelete = async (id: number) => {
    try {
      await deleteMember(id)
      message.success('删除成功')
      fetchData()
    } catch {
      message.error('删除失败')
    }
  }

  const handleSearch = () => {
    setPage(1)
    fetchData()
  }

  const handleImport = async (file: File) => {
    setImportLoading(true)
    setImportResult(null)
    try {
      const res = await importMembers(file)
      setImportResult(res.data.data)
      if (res.data.data.failCount === 0) {
        message.success(`成功导入 ${res.data.data.successCount} 条记录`)
      } else {
        message.warning(`导入完成：成功 ${res.data.data.successCount} 条，失败 ${res.data.data.failCount} 条`)
      }
      fetchData()
    } catch {
      message.error('导入失败')
    } finally {
      setImportLoading(false)
    }
    return false
  }

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      await exportMembers(format)
      message.success(`导出 ${format.toUpperCase()} 成功`)
    } catch {
      message.error('导出失败')
    }
  }

  const exportMenuItems: MenuProps['items'] = [
    { key: 'json', label: '导出 JSON', onClick: () => handleExport('json') },
    { key: 'csv', label: '导出 CSV', onClick: () => handleExport('csv') },
  ]

  const uploadProps: UploadProps = {
    accept: '.json,.csv',
    showUploadList: false,
    beforeUpload: handleImport,
  }

  const columns: ColumnsType<MemberInfo> = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (text: string, record: MemberInfo) => (
        <a onClick={() => navigate(`/members/${record.memberId}`)}>{text}</a>
      ),
    },
    {
      title: '性别',
      dataIndex: 'gender',
      key: 'gender',
      width: 80,
      render: (gender: string) => (
        <Tag color={gender === '男' ? 'blue' : 'pink'}>{gender}</Tag>
      ),
    },
    {
      title: '世代',
      dataIndex: 'generation',
      key: 'generation',
      width: 80,
      sorter: (a, b) => a.generation - b.generation,
    },
    {
      title: '出生日期',
      dataIndex: 'birthDate',
      key: 'birthDate',
      width: 120,
      render: (val: string | null) => val || '-',
    },
    {
      title: '逝世日期',
      dataIndex: 'deathDate',
      key: 'deathDate',
      width: 120,
      render: (val: string | null) => val || '-',
    },
    {
      title: '配偶ID',
      dataIndex: 'spouseId',
      key: 'spouseId',
      width: 80,
      render: (val: number | null) => (val ? `${val}` : '-'),
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      ellipsis: true,
      render: (val: string | null) => val || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: unknown, record: MemberInfo) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/members/${record.memberId}`)}
          >
            查看
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => navigate(`/members/${record.memberId}/edit`)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该族员？"
            description="删除后无法恢复"
            onConfirm={() => handleDelete(record.memberId)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>族人管理</Title>
        <Space>
          <Button icon={<UploadOutlined />} onClick={() => { setImportModalOpen(true); setImportResult(null) }}>
            导入
          </Button>
          <Dropdown menu={{ items: exportMenuItems }}>
            <Button icon={<DownloadOutlined />}>导出</Button>
          </Dropdown>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/members/new')}>
            新增族人
          </Button>
        </Space>
      </div>

      <Space style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        <Input
          placeholder="搜索姓名"
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
          onPressEnter={handleSearch}
          style={{ width: 200 }}
          allowClear
        />
        <Select
          placeholder="选择世代"
          value={generation}
          onChange={val => setGeneration(val)}
          allowClear
          style={{ width: 120 }}
        >
          {Array.from({ length: 20 }, (_, i) => (
            <Select.Option key={i + 1} value={i + 1}>
              第{i + 1}代
            </Select.Option>
          ))}
        </Select>
        <Select
          placeholder="选择性别"
          value={gender}
          onChange={val => setGender(val)}
          allowClear
          style={{ width: 120 }}
        >
          <Select.Option value="男">男</Select.Option>
          <Select.Option value="女">女</Select.Option>
        </Select>
        <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
          搜索
        </Button>
      </Space>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="memberId"
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (t) => `共 ${t} 条记录`,
          onChange: (p, ps) => {
            setPage(p)
            setPageSize(ps)
          },
        }}
      />

      <Modal
        title="批量导入族人"
        open={importModalOpen}
        onCancel={() => { setImportModalOpen(false); setImportResult(null) }}
        footer={null}
        width={640}
        destroyOnClose
      >
        {importResult ? (
          <div>
            <Row gutter={16} style={{ marginBottom: 24 }}>
              <Col span={8}>
                <Card>
                  <Statistic title="总计" value={importResult.successCount + importResult.failCount} />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic title="成功" value={importResult.successCount} valueStyle={{ color: '#52c41a' }} />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic title="失败" value={importResult.failCount} valueStyle={{ color: '#ff4d4f' }} />
                </Card>
              </Col>
            </Row>
            {importResult.errors.length > 0 && (
              <>
                <Typography.Title level={5}>错误详情</Typography.Title>
                <Table
                  columns={[
                    { title: '行号', dataIndex: 'line', key: 'line', width: 80 },
                    { title: '内容', dataIndex: 'content', key: 'content', width: 200, ellipsis: true },
                    { title: '错误信息', dataIndex: 'error', key: 'error' },
                  ]}
                  dataSource={importResult.errors.map((e, i) => ({ ...e, key: i }))}
                  pagination={false}
                  size="small"
                  scroll={{ y: 240 }}
                />
              </>
            )}
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <Button type="primary" onClick={() => { setImportModalOpen(false); setImportResult(null) }}>
                关闭
              </Button>
            </div>
          </div>
        ) : (
          <Upload.Dragger {...uploadProps} disabled={importLoading}>
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">{importLoading ? '正在导入...' : '点击或拖拽文件到此区域上传'}</p>
            <p className="ant-upload-hint">
              支持 .json 和 .csv 格式文件，单次上传大小不超过 10MB
            </p>
          </Upload.Dragger>
        )}
      </Modal>
    </Card>
  )
}