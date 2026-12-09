'use strict';

/** Ccode 视频驱动，统一 Seedance 与 Wan 的 OpenAI Video 请求协议。 */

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
  const body = {
    model,
    prompt: String(fields.prompt || '').trim(),
    seconds: String(Number(fields.seconds)),
    aspect_ratio: String(fields.aspectRatio),
    resolution: String(facet.resolution),
  };

  if (fields.mode === 'first-last-frame') {
    if (model !== 'wan-4') throw new Error('仅 Wan 4 (HappyWan) 支持首尾帧');
    if (!media.firstFrame?.[0]) throw new Error('请提供首帧');
    body.input_reference = media.firstFrame[0];
    if (media.lastFrame?.[0]) body.image_end = media.lastFrame[0];
  } else {
    if (media.multiImage?.length) body.images = media.multiImage;
    if (media.multiVideo?.length) body.videos = media.multiVideo;
    if (media.multiAudio?.length) body.audios = media.multiAudio;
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
