import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, Form, Input, Select, DatePicker, InputNumber, Button, message, Space, Typography } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { getMemberById, createMember, updateMember } from '../../api/member'

const { Title } = Typography
const { TextArea } = Input

export function MemberFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isEdit && id) {
      setLoading(true)
      getMemberById(Number(id))
        .then((res) => {
          const data = res.data.data
          form.setFieldsValue({
            ...data,
            birthDate: data.birthDate ? dayjs(data.birthDate) : undefined,
            deathDate: data.deathDate ? dayjs(data.deathDate) : undefined,
          })
        })
        .catch(() => message.error('获取成员信息失败'))
        .finally(() => setLoading(false))
    }
  }, [isEdit, id, form])

  const handleSubmit = async (rawValues: Record<string, unknown>) => {
    setSubmitting(true)
    try {
      const values = {
        name: rawValues['name'] as string,
        gender: rawValues['gender'] as string,
        generation: rawValues['generation'] as number,
        birthDate: rawValues['birthDate'] ? (rawValues['birthDate'] as dayjs.Dayjs).format('YYYY-MM-DD') : undefined,
        deathDate: rawValues['deathDate'] ? (rawValues['deathDate'] as dayjs.Dayjs).format('YYYY-MM-DD') : undefined,
        fatherId: rawValues['fatherId'] ? Number(rawValues['fatherId']) : undefined,
        motherId: rawValues['motherId'] ? Number(rawValues['motherId']) : undefined,
        spouseId: rawValues['spouseId'] ? Number(rawValues['spouseId']) : undefined,
        remark: rawValues['remark'] as string | undefined,
      }

      if (isEdit && id) {
        await updateMember(Number(id), values)
        message.success('更新成功')
      } else {
        await createMember(values)
        message.success('创建成功')
      }
      navigate('/members')
    } catch {
      message.error(isEdit ? '更新失败' : '创建失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card
      loading={loading}
      extra={
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/members')}>
          返回列表
        </Button>
      }
    >
      <Title level={4} style={{ marginBottom: 24 }}>
        {isEdit ? '编辑族人' : '新增族人'}
      </Title>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ maxWidth: 600 }}
        initialValues={{ gender: '男', generation: 1 }}
      >
        <Form.Item
          name="name"
          label="姓名"
          rules={[
            { required: true, message: '请输入姓名' },
            { max: 50, message: '姓名不超过50个字符' },
          ]}
        >
          <Input placeholder="请输入姓名" />
        </Form.Item>

        <Form.Item
          name="gender"
          label="性别"
          rules={[{ required: true, message: '请选择性别' }]}
        >
          <Select placeholder="请选择性别">
            <Select.Option value="男">男</Select.Option>
            <Select.Option value="女">女</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="generation"
          label="世代"
          rules={[{ required: true, message: '请输入世代' }]}
        >
          <InputNumber min={1} max={100} style={{ width: '100%' }} placeholder="请输入世代" />
        </Form.Item>

        <Form.Item name="birthDate" label="出生日期">
          <DatePicker style={{ width: '100%' }} placeholder="请选择出生日期" />
        </Form.Item>

        <Form.Item name="deathDate" label="逝世日期">
          <DatePicker style={{ width: '100%' }} placeholder="请选择逝世日期" />
        </Form.Item>

        <Form.Item name="fatherId" label="父亲ID">
          <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入父亲ID" />
        </Form.Item>

        <Form.Item name="motherId" label="母亲ID">
          <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入母亲ID" />
        </Form.Item>

        <Form.Item name="spouseId" label="配偶ID">
          <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入配偶ID" />
        </Form.Item>

        <Form.Item name="remark" label="备注">
          <TextArea rows={4} placeholder="请输入备注" maxLength={500} showCount />
        </Form.Item>

        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={submitting}>
              {isEdit ? '保存修改' : '确认创建'}
            </Button>
            <Button onClick={() => navigate('/members')}>取消</Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  )
}