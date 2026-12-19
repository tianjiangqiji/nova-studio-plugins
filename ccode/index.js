'use strict';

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

function formatVideoReferences(text, payload) {
  return text.replace(/@(图片?|视频|音频)(\d+)/g, (tag, kind, index) => {
    const image = kind.startsWith('图');
    if (image && (payload.input_reference || payload.first_frame || payload.image)) {
      if (index === '1') return '首帧';
      if (index === '2' && (payload.image_end || payload.last_frame)) return '尾帧';
    }
    const refs = image ? payload.images : kind === '视频' ? payload.videos : payload.audios;
    if (!refs?.[Number(index) - 1]) throw new Error(`找不到 ${tag} 对应的素材`);
    if (payload.model === 'minimax-h3') return `<${image ? 'Picture' : 'Audio'} ${index}>`;
    if (payload.model === 'muse-video') return `@${image ? 'Image' : kind === '视频' ? 'Video' : 'Audio'}${index}`;
    return `第${index}${image ? '张参考图' : `段参考${kind}`}`;
  });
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

  const images = media.multiImage || [];
  const videos = media.multiVideo || [];
  const audios = media.multiAudio || [];
  const first = media.firstFrame?.[0];
  const last = media.lastFrame?.[0];
  const frameMode = fields.mode === 'first-last-frame' || fields.mode === 'first-frame';
  if (frameMode && !first) throw new Error('请提供首帧');
  const references = { model, images, videos, audios, first_frame: first, last_frame: last };
  if (!fields.draftTaskId) body.prompt = formatVideoReferences(body.prompt, references);
  const limit = model === 'muse-video' ? 32000 : model === 'kling-4.5' || (model === 'pixverse-v7' && !first) ? 10000 : 5000;
  if (body.prompt.length > limit) throw new Error(`提示词最多 ${limit} 字符`);
  if (model.startsWith('seedance-') || model.startsWith('wan-')) {
    if (first) body.input_reference = first;
    if (last) body.image_end = last;
    if (images.length) body.images = images;
    if (videos.length) body.videos = videos;
    if (audios.length) body.audios = audios;
  } else {
    body.resolution = body.resolution.toLowerCase();
    if (model === 'grok-imagine-video-1.5' && body.resolution === '1080p' && (images.length || last)) {
      throw new Error('Grok 1080P 仅支持纯文本或单张首帧，请改用 480P 或 720P');
    }
    if (first) body[model === 'gemini-omni-1.2-flash' ? 'image' : 'first_frame'] = first;
    if (last) body.last_frame = last;
    if (model === 'minimax-h3') {
      body.style = fields.style;
      if (fields.seed !== undefined) body.seed = fields.seed;
    }
    if (model === 'gemini-omni-1.2-flash' && fields.negativePrompt) body.negative_prompt = fields.negativePrompt;
    if (model === 'kling-4.5') {
      body.watermark = fields.watermark;
      body.return_last_frame = fields.returnLastFrame;
      if (fields.draftTaskId) {
        if (!/^kd_\S+$/.test(fields.draftTaskId) || body.resolution !== '1080p' || first) throw new Error('转正需要有效的样片 ID 和 1080P 分辨率');
        body.draft_task_id = fields.draftTaskId;
        delete body.prompt;
        delete body.seconds;
        delete body.aspect_ratio;
      } else {
        body.generate_audio = fields.generateAudio;
        if (body.resolution === '480p') body.draft = true;
      }
    }
    if (model === 'muse-video') {
      body.mode = fields.mode === 'multi-reference' ? 'generate' : fields.mode;
      body.generate_audio = fields.generateAudio;
      if (fields.audioPrompt) body.audio_prompt = fields.audioPrompt;
      if (fields.previousTaskId) body.previous_video = { task_id: fields.previousTaskId };
      if (fields.scenes) {
        body.scenes = fields.scenes.map(shot => ({ prompt: formatVideoReferences(shot.prompt, references), duration: shot.time }));
        if (!body.prompt) body.prompt = body.scenes[0].prompt;
        delete body.seconds;
      }
      if (fields.keyframes) {
        body.keyframes = fields.keyframes.map(shot => ({ prompt: formatVideoReferences(shot.prompt, references), timestamp: shot.time }));
      }
      if (images.length) body.images = images;
      if (videos.length) body.videos = videos;
      if (audios.length) body.audios = audios;
    } else {
      const pixverse = model === 'pixverse-v7';
      if (images.length) body.reference_images = pixverse ? images.map(image_url => ({ image_url })) : images;
      if (videos.length) body.reference_videos = pixverse ? videos.map(video_url => ({ video_url })) : videos;
      if (audios.length) body.reference_audios = pixverse ? audios.map(audio_url => ({ audio_url })) : audios;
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
    const lastFrameUrl = pickString(data, ['last_frame_url', 'data.last_frame_url']);
    const draftTaskId = pickString(data, ['draft_task_id', 'draft.draft_task_id', 'data.draft_task_id', 'data.draft.draft_task_id']);
    const draft = data.draft ?? data.data?.draft;
    return {
      state: 'completed',
      progress: 100,
      assets: [
        {
          kind: 'video',
          url: videoUrl,
          mime: 'video/mp4',
          ...(ctx.model === 'muse-video' && { taskId: ctx.upstreamTaskId }),
          ...(/^https?:\/\//i.test(lastFrameUrl) && { lastFrameUrl }),
          ...(draftTaskId && draft?.upgradable !== false && { draftTaskId, upgradeExpiresAt: draft?.upgrade_expires_at }),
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
