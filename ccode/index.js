'use strict';

/**
 * Ccode API 视频驱动（Seedance 2 / Seedance 2.5 / MiniMax H3 统一适配）
 *
 * 协议差异（对齐 Ccode 商业版上游网关）：
 * - Seedance 系列：/v1/videos，不传 size 与 workflow_id；参考视频/音频字段为 videos / audios；
 *   900 按次特惠模型自动补充「时长 15 秒 / 30 秒」保护后缀。
 * - MiniMax H3 系列：/v1/videos，首尾帧传 workflow_id: "fl2v"，2K/4K 传 size；
 *   参考视频/音频字段为 reference_videos / reference_audios。
 */

function pickString(obj, paths) {
  for (const rawPath of paths) {
    const parts = rawPath.split('.');
    let cursor = obj;
    for (const part of parts) {
      if (cursor == null || typeof cursor !== 'object') {
        cursor = undefined;
        break;
      }
      cursor = /^\d+$/.test(part) && Array.isArray(cursor) ? cursor[Number(part)] : cursor[part];
    }
    if (typeof cursor === 'string' && cursor.trim() !== '') {
      return cursor.trim();
    }
  }
  return '';
}

function pickNumber(obj, paths) {
  for (const rawPath of paths) {
    const parts = rawPath.split('.');
    let cursor = obj;
    for (const part of parts) {
      if (cursor == null || typeof cursor !== 'object') {
        cursor = undefined;
        break;
      }
      cursor = cursor[part];
    }
    if (typeof cursor === 'number' && Number.isFinite(cursor)) return cursor;
    if (typeof cursor === 'string' && cursor.trim() !== '') {
      const cleaned = Number(cursor.replace('%', '').trim());
      if (Number.isFinite(cleaned)) return cleaned;
    }
  }
  return null;
}

function buildSubmit(ctx) {
  const model = String(ctx.model || '').trim();
  const fields = ctx.fields || {};
  const media = ctx.media || {};
  const facet = ctx.facet || {};
  const isSeedance = model.startsWith('seedance-');

  let prompt = String(fields.prompt || '').trim();
  if (isSeedance && model.includes('-900-c')) {
    const reqSeconds = model.includes('2.5') ? 30 : 15;
    const regex = new RegExp(`(?:时长\\s*${reqSeconds}|${reqSeconds}\\s*(?:秒|s))`, 'i');
    if (!regex.test(prompt)) {
      prompt = `${prompt}，时长 ${reqSeconds} 秒`;
    }
  }

  const body = {
    model,
    prompt,
    seconds: String(Number(fields.seconds || (isSeedance && model.includes('-900-c') ? (model.includes('2.5') ? 30 : 15) : 5))),
  };
  if (fields.aspectRatio) {
    body.aspect_ratio = String(fields.aspectRatio);
  }

  const images = fields.mode === 'first-last-frame'
    ? [...(media.firstFrame || []), ...(media.lastFrame || [])]
    : (media.multiImage || []);
  if (images.length > 0) {
    body.images = images;
  }

  const videos = media.multiVideo || [];
  const audios = media.multiAudio || [];

  if (isSeedance) {
    if (!model.includes('-900-c')) {
      if (videos.length > 0) body.videos = videos;
      if (audios.length > 0) body.audios = audios;
    }
  } else {
    const resolution = String(facet.resolution || '').toUpperCase();
    if (resolution === '2K' || resolution === '4K') {
      body.size = resolution;
    }
    if (fields.mode === 'first-last-frame') {
      body.workflow_id = 'fl2v';
    }
    if (videos.length > 0) body.reference_videos = videos;
    if (audios.length > 0) body.reference_audios = audios;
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
  if (!payload || typeof payload !== 'object') {
    throw new Error('上游创建响应无效');
  }
  const taskId = pickString(payload, ['id', 'task_id', 'data.id', 'data.task_id']);
  if (!taskId) {
    const err = pickString(payload, ['error.message', 'error', 'message', 'msg', 'detail']);
    throw new Error(err || '上游响应里找不到任务 ID');
  }
  return { taskId };
}

function buildQuery(upstreamTaskId, ctx) {
  return {
    url: `${ctx.baseUrl}/v1/videos/${encodeURIComponent(upstreamTaskId)}`,
    method: 'GET',
    headers: {
      Authorization: `Bearer ${ctx.apiKey}`,
    },
  };
}

function parseTaskResult(payload, ctx) {
  const data = payload && typeof payload === 'object' ? payload : {};
  const rawStatus = pickString(data, ['status', 'state', 'data.status', 'data.state']).toLowerCase();
  const progressRaw = pickNumber(data, ['progress', 'data.progress']);

  if (['completed', 'success', 'succeeded', 'done'].includes(rawStatus)) {
    const fallbackUrl = `${ctx.baseUrl}/v1/videos/${encodeURIComponent(ctx.upstreamTaskId)}/content`;
    const videoUrl = pickString(data, [
      'video_url',
      'url',
      'download_url',
      'output.url',
      'output.video_url',
      'output',
      'result.url',
      'result.video_url',
      'result',
      'data.0.url',
      'data.0.video_url',
      'data.0',
    ]) || fallbackUrl;
    const posterUrl = pickString(data, ['cover_url', 'cover_image_url', 'thumbnail_url']);
    const durationSec = pickNumber(data, ['duration', 'seconds']);
    return {
      state: 'completed',
      progress: 100,
      assets: [
        {
          kind: 'video',
          url: videoUrl,
          mime: 'video/mp4',
          ...(posterUrl ? { posterUrl } : {}),
          ...(durationSec !== null ? { durationSec } : {}),
        },
      ],
    };
  }

  if (['failed', 'fail', 'error', 'failure'].includes(rawStatus)) {
    const error = pickString(data, [
      'fail_reason',
      'reason',
      'error.message',
      'error',
      'message',
      'msg',
      'detail',
    ]);
    return {
      state: 'failed',
      error: error || '视频生成失败',
    };
  }

  if (['queued', 'pending', 'queueing', 'preparing', 'waiting', 'submitted', 'not_start'].includes(rawStatus)) {
    return {
      state: 'queued',
      progress: progressRaw !== null ? Math.max(0, Math.min(100, progressRaw)) : 0,
    };
  }

  return {
    state: 'processing',
    progress: progressRaw !== null ? Math.max(0, Math.min(100, progressRaw)) : 0,
  };
}

module.exports = {
  buildSubmit,
  parseSubmitResponse,
  buildQuery,
  parseTaskResult,
};
