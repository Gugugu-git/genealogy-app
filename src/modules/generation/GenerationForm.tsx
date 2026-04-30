import { useEffect } from 'react'
import { Form, Input, InputNumber, Modal } from 'antd'
import type { GenerationRule } from '../../types'

const { TextArea } = Input

interface GenerationFormProps {
  open: boolean
  editingRecord: GenerationRule | null
  confirmLoading: boolean
  onCancel: () => void
  onSubmit: (values: { generation: number; character: string; description?: string }) => void
}

export function GenerationForm({ open, editingRecord, confirmLoading, onCancel, onSubmit }: GenerationFormProps) {
  const [form] = Form.useForm()
  const isEdit = !!editingRecord

  useEffect(() => {
    if (open) {
      if (editingRecord) {
        form.setFieldsValue({
          generation: editingRecord.generation,
          character: editingRecord.character,
          description: editingRecord.description ?? undefined,
        })
      } else {
        form.resetFields()
      }
    }
  }, [open, editingRecord, form])

  const handleOk = async () => {
    try {
      const values = await form.validateFields()
      onSubmit({
        generation: values.generation,
        character: values.character,
        description: values.description || undefined,
      })
    } catch {
      // validation failed, do nothing
    }
  }

  return (
    <Modal
      title={isEdit ? '编辑字辈' : '新增字辈'}
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={confirmLoading}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: 16 }}
        initialValues={{ generation: undefined, character: '', description: undefined }}
      >
        <Form.Item
          name="generation"
          label="世代编号"
          rules={[{ required: true, message: '请输入世代编号' }]}
        >
          <InputNumber min={1} max={100} style={{ width: '100%' }} placeholder="请输入世代编号" disabled={isEdit} />
        </Form.Item>

        <Form.Item
          name="character"
          label="字辈用字"
          rules={[
            { required: true, message: '请输入字辈用字' },
            { max: 10, message: '不超过10个字符' },
          ]}
        >
          <Input placeholder="请输入字辈用字" />
        </Form.Item>

        <Form.Item name="description" label="说明">
          <TextArea rows={3} placeholder="请输入说明（可选）" maxLength={200} showCount />
        </Form.Item>
      </Form>
    </Modal>
  )
}