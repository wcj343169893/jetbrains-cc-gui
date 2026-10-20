'use strict';

/**
 * 发送时的模型解析：会话窗口里手动选择的模型优先，provider 配置只负责把内置 Claude 模型映射成端点认识的 id。
 *
 * 规则与前端 ButtonArea.applyModelMapping 的显示保持一致（用户看到哪个名字就发哪个）：
 *  - 未选择模型 → provider 主模型（ANTHROPIC_MODEL，否则 sonnet/opus/haiku 映射）；
 *  - 选的是内置 Claude 模型（含 sonnet/opus/haiku）→ 对应家族映射，其次 ANTHROPIC_MODEL，都没有则原样；
 *  - 选的是其他内置 Claude 模型（如 claude-fable-5）→ ANTHROPIC_MODEL，没有则原样；
 *  - 选的是自定义模型（非 claude- 开头）→ 原样发送，不被 provider 默认模型覆盖。
 * UI 选择带 [1m] 后缀时，映射结果也补上该后缀。
 */

const FAMILY_ENV_KEYS = {
  opus: 'ANTHROPIC_DEFAULT_OPUS_MODEL',
  haiku: 'ANTHROPIC_DEFAULT_HAIKU_MODEL',
  sonnet: 'ANTHROPIC_DEFAULT_SONNET_MODEL',
};

function envValue(env, key) {
  const v = env && env[key];
  return v == null ? '' : String(v).trim();
}

/** provider 主模型（未在 UI 选择模型时使用）。 */
function providerDefaultModel(env) {
  return envValue(env, 'ANTHROPIC_MODEL')
    || envValue(env, 'ANTHROPIC_DEFAULT_SONNET_MODEL')
    || envValue(env, 'ANTHROPIC_DEFAULT_OPUS_MODEL')
    || envValue(env, 'ANTHROPIC_DEFAULT_HAIKU_MODEL');
}

/**
 * @param {string} uiModel 会话窗口选择的模型 id（可能带 [1m]）
 * @param {object|null} env 激活 provider 的 settingsConfig.env（无 provider 时为空）
 * @returns {string}
 */
function resolveSendModel(uiModel, env) {
  const selected = String(uiModel || '').trim();
  const providerEnv = env && typeof env === 'object' ? env : {};
  if (!selected) return providerDefaultModel(providerEnv);

  const base = selected.replace(/\[1m\]$/i, '');
  const lower = base.toLowerCase();
  if (!lower.startsWith('claude-')) return selected;

  const family = Object.keys(FAMILY_ENV_KEYS).find((f) => lower.includes(f));
  const mapped = (family && envValue(providerEnv, FAMILY_ENV_KEYS[family]))
    || envValue(providerEnv, 'ANTHROPIC_MODEL');
  if (!mapped) return selected;

  const wants1M = base !== selected;
  if (wants1M && !/\[1m\]$/i.test(mapped)) return `${mapped}[1m]`;
  return mapped;
}

module.exports = { resolveSendModel, providerDefaultModel };
