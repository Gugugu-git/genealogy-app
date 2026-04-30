import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, Descriptions, Tag, Button, Space, Table, Typography, message, Spin, Divider } from 'antd'
import { ArrowLeftOutlined, EditOutlined } from '@ant-design/icons'
import { getMemberById, getMemberChildren, getMemberSpouse, getMemberParents } from '../../api/member'
import type { MemberInfo } from '../../types'
import type { ColumnsType } from 'antd/es/table'

const { Title, Text } = Typography

export function MemberDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [loading, setLoading] = useState(true)
  const [member, setMember] = useState<MemberInfo | null>(null)
  const [spouse, setSpouse] = useState<MemberInfo | null>(null)
  const [children, setChildren] = useState<MemberInfo[]>([])
  const [parents, setParents] = useState<{ father: MemberInfo | null; mother: MemberInfo | null }>({
    father: null,
    mother: null,
  })

  useEffect(() => {
    if (!id) return
    const memberId = Number(id)
    setLoading(true)

    Promise.all([
      getMemberById(memberId),
      getMemberSpouse(memberId),
      getMemberChildren(memberId),
      getMemberParents(memberId),
    ])
      .then(([memberRes, spouseRes, childrenRes, parentsRes]) => {
        setMember(memberRes.data.data)
        setSpouse(spouseRes.data.data)
        setChildren(childrenRes.data.data)
        setParents(parentsRes.data.data)
      })
      .catch(() => message.error('获取成员信息失败'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <Card>
        <Spin size="large" style={{ display: 'flex', justifyContent: 'center', padding: 60 }} />
      </Card>
    )
  }

  if (!member) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: 60 }}>
          <Text type="danger">族员不存在</Text>
          <br />
          <Button type="link" onClick={() => navigate('/members')}>返回列表</Button>
        </div>
      </Card>
    )
  }

  const childrenColumns: ColumnsType<MemberInfo> = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: MemberInfo) => (
        <a onClick={() => navigate(`/members/${record.memberId}`)}>{text}</a>
      ),
    },
    {
      title: '性别',
      dataIndex: 'gender',
      key: 'gender',
      render: (gender: string) => (
        <Tag color={gender === '男' ? 'blue' : 'pink'}>{gender}</Tag>
      ),
    },
    {
      title: '出生日期',
      dataIndex: 'birthDate',
      key: 'birthDate',
      render: (val: string | null) => val || '-',
    },
  ]

  return (
    <Card
      extra={
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/members')}>
            返回列表
          </Button>
          <Button type="primary" icon={<EditOutlined />} onClick={() => navigate(`/members/${member.memberId}/edit`)}>
            编辑
          </Button>
        </Space>
      }
    >
      <Title level={4}>族人详情</Title>

      <Descriptions bordered column={2} style={{ marginBottom: 24 }}>
        <Descriptions.Item label="姓名">{member.name}</Descriptions.Item>
        <Descriptions.Item label="性别">
          <Tag color={member.gender === '男' ? 'blue' : 'pink'}>{member.gender}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="世代">第{member.generation}代</Descriptions.Item>
        <Descriptions.Item label="出生日期">{member.birthDate || '-'}</Descriptions.Item>
        <Descriptions.Item label="逝世日期">{member.deathDate || '-'}</Descriptions.Item>
        <Descriptions.Item label="配偶">
          {spouse ? (
            <a onClick={() => navigate(`/members/${spouse.memberId}`)}>
              {spouse.name}
            </a>
          ) : (
            '-'
          )}
        </Descriptions.Item>
        <Descriptions.Item label="父亲">
          {parents.father ? (
            <a onClick={() => navigate(`/members/${parents.father!.memberId}`)}>
              {parents.father.name}
            </a>
          ) : (
            '-'
          )}
        </Descriptions.Item>
        <Descriptions.Item label="母亲">
          {parents.mother ? (
            <a onClick={() => navigate(`/members/${parents.mother!.memberId}`)}>
              {parents.mother.name}
            </a>
          ) : (
            '-'
          )}
        </Descriptions.Item>
        <Descriptions.Item label="备注" span={2}>
          {member.remark || '-'}
        </Descriptions.Item>
      </Descriptions>

      <Divider />

      <Title level={5} style={{ marginBottom: 16 }}>子女列表</Title>
      {children.length > 0 ? (
        <Table
          columns={childrenColumns}
          dataSource={children}
          rowKey="memberId"
          pagination={false}
          size="small"
        />
      ) : (
        <Text type="secondary">暂无子女信息</Text>
      )}
    </Card>
  )
}