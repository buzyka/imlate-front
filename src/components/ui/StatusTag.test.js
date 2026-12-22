// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import StatusTag from './StatusTag.vue'

const mountTag = (props) =>
  mount(StatusTag, { props, global: { plugins: [ElementPlus], stubs: { transition: false } } })

for (const [status, type, text] of [
  ['signed_in', 'success', 'Signed in'],
  ['signed_out', 'warning', 'Signed out'],
  ['not_signed', 'info', 'Not signed'],
]) {
  test(`renders ${status} as a ${type} tag reading "${text}"`, () => {
    const wrapper = mountTag({ status })

    assert.ok(wrapper.classes().includes(`el-tag--${type}`))
    assert.equal(wrapper.text(), text)
  })
}

test('falls back to Not signed for an unknown status', () => {
  const wrapper = mountTag({ status: 'unknown' })

  assert.ok(wrapper.classes().includes('el-tag--info'))
  assert.equal(wrapper.text(), 'Not signed')
})

test('soft adds the status-tag--soft shape and size passes through', () => {
  const plain = mountTag({ status: 'signed_in' })
  const soft = mountTag({ status: 'signed_in', soft: true, size: 'small' })

  assert.equal(plain.classes().includes('status-tag--soft'), false)
  assert.ok(soft.classes().includes('status-tag--soft'))
  assert.ok(soft.classes().includes('el-tag--small'))
})
