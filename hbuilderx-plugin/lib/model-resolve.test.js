'use strict';

/**
 * 发送模型解析单测：会话窗口手动选择的模型必须优先于 provider 默认模型。
 *
 * 跑法：node --test hbuilderx-plugin/lib/model-resolve.test.js
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { resolveSendModel } = require('./model-resolve');

const familyEnv = {
  ANTHROPIC_MODEL: 'main-model',
  ANTHROPIC_DEFAULT_SONNET_MODEL: 'sonnet-mapped',
  ANTHROPIC_DEFAULT_OPUS_MODEL: 'opus-mapped',
  ANTHROPIC_DEFAULT_HAIKU_MODEL: 'haiku-mapped',
};

test('无 provider 时原样发送 UI 选择', () => {
  assert.equal(resolveSendModel('claude-opus-4-8', null), 'claude-opus-4-8');
  assert.equal(resolveSendModel('claude-haiku-4-5', {}), 'claude-haiku-4-5');
});

test('未选择模型时回退到 provider 主模型', () => {
  assert.equal(resolveSendModel('', familyEnv), 'main-model');
  assert.equal(resolveSendModel('', { ANTHROPIC_DEFAULT_OPUS_MODEL: 'o' }), 'o');
  assert.equal(resolveSendModel('', null), '');
});

test('切换内置模型时按家族映射，而不是始终用 ANTHROPIC_MODEL', () => {
  assert.equal(resolveSendModel('claude-sonnet-4-6', familyEnv), 'sonnet-mapped');
  assert.equal(resolveSendModel('claude-opus-4-8', familyEnv), 'opus-mapped');
  assert.equal(resolveSendModel('claude-haiku-4-5', familyEnv), 'haiku-mapped');
});

test('家族无映射时回退 ANTHROPIC_MODEL（与前端显示一致）', () => {
  assert.equal(resolveSendModel('claude-haiku-4-5', { ANTHROPIC_MODEL: 'main-model' }), 'main-model');
  assert.equal(resolveSendModel('claude-fable-5', familyEnv), 'main-model');
});

test('provider 未配置任何映射时原样发送内置模型', () => {
  assert.equal(resolveSendModel('claude-opus-4-7', { ANTHROPIC_BASE_URL: 'x' }), 'claude-opus-4-7');
});

test('自定义模型不被 provider 默认模型覆盖', () => {
  assert.equal(resolveSendModel('deepseek-v4-flash', familyEnv), 'deepseek-v4-flash');
  assert.equal(resolveSendModel('glm-5[1m]', familyEnv), 'glm-5[1m]');
});

test('UI 选择 1M 时映射结果补 [1m]，已带后缀不重复', () => {
  assert.equal(resolveSendModel('claude-sonnet-4-6[1m]', familyEnv), 'sonnet-mapped[1m]');
  assert.equal(
    resolveSendModel('claude-sonnet-4-6[1m]', { ANTHROPIC_MODEL: 'deepseek-v4-pro[1m]' }),
    'deepseek-v4-pro[1m]',
  );
});
