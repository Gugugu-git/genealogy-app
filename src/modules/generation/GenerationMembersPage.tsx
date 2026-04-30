import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, Table, Button, Tag, Space, message, Typography } from 'antd'
import { ArrowLeftOutlined, SortAscendingOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { getMembersByGeneration, sortMembers, getGenerations } from '../../api/generation'
import type { MemberInfo } from '../../types'

const { Title } = Typography

export function GenerationMembersPage() {
  const navigate = useNavigate()
  const { genId } = useParams<{ genId: string }>()
  const [loading, setLoading] = useState(false)
  const [sorting, setSorting] = useState(false)
  const [data, setData] = useState<MemberInfo[]>([])
  const [genLabel, setGenLabel] = useState('')

  useEffect(() => {
    if (!genId) return
    setLoading(true)
    Promise.all([
      getGenerations(),
      getMembersByGeneration(Number(genId)),
    ])
      .then(([genRes, membersRes]) => {
        const gen = genRes.data.data.find(g => g.genId === Number(genId))
        setGenLabel(gen ? `第 ${gen.generation} 代 · ${gen.character}` : '')
        setData(membersRes.data.data)
      })
      .catch(() => message.error('获取数据失败'))
      .finally(() => setLoading(false))
  }, [genId])

  const handleSort = async () => {
    if (!genId) return
    setSorting(true)
    try {
      const res = await sortMembers(Number(genId))
      setData(res.data.data)
      message.success('排序完成')
    } catch {
      message.error('排序失败')
    } finally {
      setSorting(false)
    }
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
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      ellipsis: true,
      render: (val: string | null) => val || '-',
    },
  ]

  return (
    <Card
      extra={
        <Space>
          <Button
            icon={<SortAscendingOutlined />}
            loading={sorting}
            onClick={handleSort}
          >
            自动排序
          </Button>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/generations')}>
            返回字辈列表
          </Button>
        </Space>
      }
    >
      <Title level={4} style={{ marginBottom: 24 }}>
        字辈成员 {genLabel ? `- ${genLabel}` : ''}
      </Title>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="memberId"
        loading={loading}
        pagination={{
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (t) => `共 ${t} 位族员`,
        }}
      />
    </Card>
  )
}