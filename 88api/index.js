'use strict';

/**
 * 88API 视频驱动
 *
 * 88API 的视频模型统一走 OpenAI 风格的 POST /v1/videos + GET /v1/videos/{id}，
 * 但各模型背后的网关插件认的素材字段不一样，这里按模型分别拼请求体。
 *
 * manifest.models 里的模型 ID 写成「<88API 模型名>@<分辨率>」，
 * 例如 kling-4.0@1080p：@ 前面是提交给 88API 的 model，后面是 resolution。
 */

function pickString(obj, paths) {
  for (const rawPath of paths) {
    let cursor = obj;
    for (const part of rawPath.split('.')) {
      if (cursor == null || typeof cursor !== 'object') {
        cursor = undefined;
        break;
      }
      cursor = Array.isArray(cursor) && /^\d+$/.test(part) ? cursor[Number(part)] : cursor[part];
    }
    if (typeof cursor === 'string' && cursor.trim() !== '') return cursor.trim();
  }
  return '';
}

function pickNumber(obj, paths) {
  for (const rawPath of paths) {
    let cursor = obj;
    for (const part of rawPath.split('.')) {
      if (cursor == null || typeof cursor !== 'object') {
        cursor = undefined;
        break;
      }
      cursor = cursor[part];
    }
    if (typeof cursor === 'number' && Number.isFinite(cursor)) return cursor;
    if (typeof cursor === 'string' && cursor.trim() !== '' && Number.isFinite(Number(cursor))) {
      return Number(cursor);
    }
  }
  return null;
}

function list(value) {
  return Array.isArray(value) ? value.filter(item => typeof item === 'string' && item !== '') : [];
}

function splitModel(id) {
  const raw = String(id || '').trim();
  const at = raw.lastIndexOf('@');
  if (at <= 0) return { model: raw, resolution: '' };
  return { model: raw.slice(0, at), resolution: raw.slice(at + 1) };
}

function familyOf(model) {
  if (model.startsWith('doubao-seedance-')) return 'seedance';
  if (model.startsWith('kling-')) return 'kling';
  if (model === 'minimax-h3') return 'h3';
  if (model === 'minimax-h3-evo') return 'h3-evo';
  if (model === 'magi-2') return 'magi';
  if (model.startsWith('grok-imagine-video')) return 'grok';
  if (model.startsWith('gemini-omni-')) return 'omni';
  if (model.startsWith('wan')) return 'wan';
  return 'generic';
}

function buildSubmit(ctx) {
  const { model, resolution } = splitModel(ctx.model);
  const fields = ctx.fields || {};
  const media = ctx.media || {};
  const family = familyOf(model);
  const frameMode = fields.mode === 'first-last-frame';

  const first = frameMode ? list(media.firstFrame)[0] : undefined;
  const last = frameMode ? list(media.lastFrame)[0] : undefined;
  const images = frameMode ? [] : list(media.multiImage);
  const videos = frameMode ? [] : list(media.multiVideo);
  const audios = frameMode ? [] : list(media.multiAudio);

  const seconds = Number(fields.seconds) || 5;
  const ratio = fields.aspectRatio ? String(fields.aspectRatio) : '';

  const body = {
    model,
    prompt: String(fields.prompt || '').trim(),
    seconds,
  };
  if (resolution) body.resolution = family === 'wan' ? resolution.toUpperCase() : resolution;

  switch (family) {
    case 'seedance':
    case 'kling': {
      if (ratio) body.aspect_ratio = ratio;
      if (first) body.first_frame = first;
      if (last) body.last_frame = last;
      if (images.length) body.images = images;
      if (videos.length) body.videos = videos;
      if (audios.length) body.audios = audios;
      break;
    }
    case 'h3':
    case 'h3-evo': {
      if (ratio) body.aspect_ratio = ratio;
      const metadata = {};
      if (first) metadata.first_frame_image = first;
      if (last) metadata.last_frame_image = last;
      if (images.length) metadata.reference_images = images;
      if (audios.length) metadata.reference_audios = audios;
      if (Object.keys(metadata).length) body.metadata = metadata;
      break;
    }
    case 'magi': {
      delete body.resolution;
      if (ratio) body.aspect_ratio = ratio;
      if (images.length) body.images = images;
      if (videos.length) body.videos = videos;
      if (audios.length) body.audios = audios;
      break;
    }
    case 'grok': {
      if (ratio) body.aspect_ratio = ratio;
      if (first) body.first_frame = first;
      if (last) body.last_frame = last;
      if (images.length) body.reference_images = images;
      break;
    }
    case 'omni': {
      if (ratio) body.aspect_ratio = ratio;
      if (first) body.first_frame = first;
      if (images.length === 1) {
        body.reference_images = [{ url: images[0], role: 'reference_image' }];
      } else if (images.length > 1) {
        body.images = images;
      }
      break;
    }
    case 'wan': {
      if (ratio) body.ratio = ratio;
      const items = [];
      if (first) items.push({ type: 'first_frame', url: first });
      if (last) items.push({ type: 'last_frame', url: last });
      images.forEach(url => items.push({ type: 'reference_image', url }));
      videos.forEach(url => items.push({ type: 'reference_video', url }));
      audios.forEach(url => items.push({ type: 'reference_audio', url }));
      if (items.length) body.media = items;
      break;
    }
    default: {
      if (ratio) body.aspect_ratio = ratio;
      if (images.length) body.images = images;
    }
  }

  return {
    url: `${ctx.baseUrl}/v1/videos`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ctx.apiKey}`,
    },
    body,
  };
}

function parseSubmitResponse(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('88API 创建响应无效');
  const taskId = pickString(payload, ['id', 'task_id', 'data.id', 'data.task_id']);
  if (!taskId) {
    const err = pickString(payload, ['error.message', 'error', 'message', 'msg', 'detail']);
    throw new Error(err || '88API 响应里找不到任务 ID');
  }
  return { taskId };
}

function buildQuery(upstreamTaskId, ctx) {
  return {
    url: `${ctx.baseUrl}/v1/videos/${encodeURIComponent(upstreamTaskId)}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${ctx.apiKey}` },
  };
}

function clampProgress(value) {
  return value === null ? undefined : Math.max(0, Math.min(100, value));
}

function parseTaskResult(payload) {
  const data = payload && typeof payload === 'object' ? payload : {};
  const status = pickString(data, ['status', 'state', 'data.status']).toLowerCase();
  const progress = clampProgress(pickNumber(data, ['progress', 'data.progress']));

  if (['completed', 'succeeded', 'success', 'done'].includes(status)) {
    const url = pickString(data, [
      'url',
      'video_url',
      'result_url',
      'metadata.url',
      'metadata.video_url',
      'data.0.url',
    ]);
    if (!url) return { state: 'failed', error: '88API 报告完成，但没有返回视频地址' };
    return {
      state: 'completed',
      progress: 100,
      assets: [{ kind: 'video', url, mime: 'video/mp4' }],
    };
  }

  if (['failed', 'failure', 'error', 'cancelled', 'canceled'].includes(status)) {
    const error = pickString(data, ['error.message', 'fail_reason', 'error', 'message']);
    return { state: 'failed', error: error || '视频生成失败' };
  }

  if (['queued', 'pending', 'submitted', 'waiting', 'not_start'].includes(status)) {
    return { state: 'queued', ...(progress !== undefined ? { progress } : {}) };
  }

  return { state: 'processing', ...(progress !== undefined ? { progress } : {}) };
}

module.exports = {
  buildSubmit,
  parseSubmitResponse,
  buildQuery,
  parseTaskResult,
};
