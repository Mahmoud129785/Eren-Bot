// ═══════════════════════════════════════════════════════════
//  core/pinterest.js — عميل Pinterest الوحيد في البوت
//  تسجيل حساب/دخول تلقائي، جلسة محفوظة، بحث بنز، بحث فيديو، وبحث بالصورة (لنس).
//  المفاتيح في قسم config تحت، وهي الوحيدة اللي بتتفضى في نسخة النشر.
// ═══════════════════════════════════════════════════════════
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')

const $ = (() => {
  const load = (name) => require(name);
  const lazy = (factory) => {
    let value;
    let initialized = false;
    return () => {
      if (!initialized) {
        initialized = true;
        value = factory();
      }
      return value;
    };
  };

  const crypto = lazy(() => load('node:crypto'));
  const axios = lazy(() => load('axios'));
  const fs = lazy(() => load('fs-extra'));
  const path = lazy(() => load('path'));
  const FormData = lazy(() => load('form-data'));

  const config = {
    baseUrl: 'https://api.pinterest.com',
    auth: {
      clientId: '1431602',
      clientSecret: '492124fd20e80e0f678f7a03344875f9b6234e2b',
    },
    account: {
      password: 'Aa927282637',
      firstName: 'Gintoki',
      lastName: '',
      birthday: '1235476800',
      gender: 'unspecified',
      locale: 'ar-EG',
    },
    headers: {
      'accept-language': 'ar-EG',
      'user-agent': 'Pinterest for Android/14.43.2 (itel A665L; 13)',
      'x-pinterest-device': 'itel A665L',
      'x-pinterest-device-manufacturer': 'ITEL',
      'x-pinterest-app-type-detailed': '3',
      'x-pinterest-webview-supported': 'false',
      'x-pinterest-appstate': 'active',
      'x-node-id': 'true',
    },
    fields: {
      pin: 'pin.{id,type,title,grid_title,description,alt_text,dominant_color,link,images,image_signature,is_video,videos(),story_pin_data(),rich_metadata(),pinner(),board(),native_creator(),embed,created_at,comment_count,repin_count}',
      video: 'video.{id,duration,video_list[V_HLSV3_MOBILE,V_HLSV4,V_720P,V_EXP3,V_EXP4,V_EXP5,V_EXP6,V_EXP7]}',
    },
    sessionPath: lazy(() => path().join(DATA_DIR, 'pinterest.json')),
  };

  const encode = (value) => encodeURIComponent(String(value))
    .replace(/%20/g, '+')
    .replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

  const timestamp = () => String(Math.floor(Date.now() / 1000));
  const formEncode = (object) => new URLSearchParams(Object.entries(object).map(([key, value]) => [key, value == null ? '' : String(value)])).toString();
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  let sessionLock = null;

  const sessionStore = {
    read() {
      try {
        return fs().readJsonSync(config.sessionPath());
      } catch {
        return {};
      }
    },
    write(value) {
      const filePath = config.sessionPath();
      fs().ensureDirSync(path().dirname(filePath));
      fs().writeJsonSync(filePath, { ...(value || {}), updatedAt: new Date().toISOString() }, { spaces: 2 });
      return sessionStore.read();
    },
    patch(patchValue) {
      return sessionStore.write({ ...sessionStore.read(), ...patchValue });
    },
    getToken() {
      const session = sessionStore.read();
      return session.v5_access_token || session.access_token || null;
    },
  };

  const randomEmail = async (options = {}) => {
    const baseUrl = options.baseUrl ?? 'https://www.emailnator.com';
    const timeout = Number(options.timeout ?? 30000);
    const response = await axios().post(
      `${baseUrl}/api/generate-email`,
      { ids: options.ids ?? [2] },
      {
        timeout,
        headers: {
          'User-Agent': 'emailnator-scraper/1.0',
          Origin: baseUrl,
          Referer: `${baseUrl}/`,
          ...(options.headers || {}),
        },
      },
    );
    const email = response.data?.email;
    if (typeof email !== 'string' || !email.trim()) {
      throw new Error(`Email not generated; unexpected response: ${JSON.stringify(response.data)}`);
    }
    return email.trim();
  };

  const getDevice = () => {
    const session = sessionStore.read();
    if (session.installId && session.advertisingId) {
      return { installId: session.installId, advertisingId: session.advertisingId };
    }
    const device = {
      installId: crypto().randomBytes(16).toString('hex').slice(0, 31),
      advertisingId: crypto().randomUUID?.() ?? crypto().randomBytes(16).toString('hex'),
    };
    sessionStore.patch(device);
    return device;
  };

  const buildCookieHeader = () => Object.entries({ _ir: '0', ...(sessionStore.read().cookies || {}) })
    .filter(([, value]) => value != null && value !== '')
    .map(([key, value]) => `${key}=${value}`)
    .join('; ');

  const captureCookies = (setCookieHeaders) => {
    const headers = setCookieHeaders ? [].concat(setCookieHeaders) : [];
    if (!headers.length) return;
    const jar = { ...(sessionStore.read().cookies || {}) };
    for (const header of headers) {
      const pair = String(header).split(';', 1)[0];
      const separatorIndex = pair.indexOf('=');
      if (separatorIndex > 0) {
        jar[pair.slice(0, separatorIndex).trim()] = pair.slice(separatorIndex + 1).trim();
      }
    }
    sessionStore.patch({ cookies: jar });
  };

  const signRequest = ({ url, method = 'POST', params = {}, bodyParams = {} } = {}) => {
    if (!url) throw new TypeError('url is required');
    const parsedUrl = new URL(url);
    const queryParams = { ...Object.fromEntries(parsedUrl.searchParams), ...params };
    const signatureParams = { ...queryParams, ...bodyParams, client_id: config.auth.clientId, timestamp: timestamp() };
    delete signatureParams.oauth_signature;

    const queryString = Object.keys(signatureParams)
      .sort()
      .map((key) => `${encode(key)}=${encode(signatureParams[key])}`)
      .join('&');

    const signature = crypto()
      .createHmac('sha256', config.auth.clientSecret)
      .update(`${String(method).toUpperCase()}&${encode(`${parsedUrl.protocol}//${parsedUrl.host}${parsedUrl.pathname}`)}&${queryString}`)
      .digest('hex');

    parsedUrl.search = '';
    for (const [key, value] of Object.entries({ client_id: signatureParams.client_id, timestamp: signatureParams.timestamp, ...queryParams, oauth_signature: signature })) {
      if (value != null) parsedUrl.searchParams.set(key, String(value));
    }
    return { url: parsedUrl.toString(), signature };
  };

  const executeRequest = async ({ path: requestPath, url, method = 'GET', query = {}, data, headers = {}, responseType, auth = false } = {}) => {
    const device = getDevice();
    const rawUrl = url || `${config.baseUrl}${requestPath}`;

    let bodyParams = {};
    if (typeof data === 'string' && data.includes('=')) {
      try { bodyParams = Object.fromEntries(new URLSearchParams(data)); } catch {}
    } else if (data && typeof data === 'object' && !Buffer.isBuffer(data) && typeof data.getHeaders !== 'function') {
      bodyParams = data;
    }

    const signed = signRequest({ url: rawUrl, method, params: query, bodyParams });
    const requestHeaders = {
      ...config.headers,
      'x-pinterest-installid': device.installId,
      'x-pinterest-advertising-id': device.advertisingId,
      cookie: buildCookieHeader(),
      ...headers,
    };
    const token = sessionStore.getToken();
    if (auth && token) requestHeaders.authorization = `Bearer ${token}`;

    const response = await axios().request({
      url: signed.url,
      method,
      headers: requestHeaders,
      data,
      responseType,
      validateStatus: () => true,
    });
    captureCookies(response.headers?.['set-cookie']);
    return { ok: response.status >= 200 && response.status < 300, status: response.status, headers: response.headers, data: response.data, url: signed.url };
  };

  const isAuthError = (response) => response && (response.status === 401 || response.status === 403 || response.data?.code === 2 || response.data?.code === 3);

  const bootstrap = () => executeRequest({
    path: '/v3/gatekeeper/activate/',
    method: 'PUT',
    auth: false,
    data: formEncode({
      experiment_data: JSON.stringify({ experiments: [{ key: 'android_gestalt_auto_dark_mode' }] }),
      view_type: '14',
      view_parameter: '163',
    }),
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
  });

  const registerAccount = async (email) => {
    const account = config.account;
    const postForm = (requestPath, query, body) => executeRequest({
      path: requestPath,
      method: 'POST',
      query,
      data: body ? formEncode(body) : undefined,
      headers: body ? { 'content-type': 'application/x-www-form-urlencoded' } : undefined,
    });

    await postForm('/v3/register/progress_token/', { email });
    await postForm('/v3/sso/info/', {}, { email, view_type: '14', view_parameter: '163' });
    await postForm('/v3/users/password_strength/', {}, { password: account.password });

    const response = await postForm('/v3/register/email/', {}, {
      password: account.password,
      gender: account.gender,
      locale: account.locale,
      username: '',
      ui_component: 'signup:continue_button',
      email,
      first_name: account.firstName,
      last_name: account.lastName || '',
      birthday: String(account.birthday),
      recaptcha_v3_token: 'default',
      view_type: '10',
      view_parameter: '3737',
    });

    const data = response?.data?.data;
    if (response.ok && data) {
      sessionStore.patch({
        account: { email, first_name: account.firstName, last_name: account.lastName || '' },
        access_token: data.access_token ?? null,
        v5_access_token: data.v5_access_token ?? null,
        v5_refresh_token: data.v5_refresh_token ?? null,
        last_error: undefined,
      });
    } else {
      sessionStore.patch({ last_error: { status: response?.status, data: response?.data, at: new Date().toISOString(), email } });
    }
    return response;
  };

  const ensureSession = async (force = false) => {
    if (!force && sessionStore.getToken()) return;
    if (sessionLock) return sessionLock;

    sessionLock = (async () => {
      try {
        if (force) {
          sessionStore.patch({ access_token: null, v5_access_token: null, v5_refresh_token: null });
        }
        for (let attempt = 0; attempt < 3 && !sessionStore.getToken(); attempt += 1) {
          if (attempt === 0 || !sessionStore.read().cookies?.tst) {
            try { await bootstrap(); } catch {}
            await sleep(300 + attempt * 400);
          }
          let email = null;
          try {
            email = await randomEmail();
          } catch {
            sessionStore.patch({ last_error: { message: 'Failed to generate email', at: new Date().toISOString() } });
            await sleep(500 + attempt * 500);
            continue;
          }
          await registerAccount(email);
          if (sessionStore.getToken()) return;
          sessionStore.patch({ cookies: { _ir: '0' } });
          await sleep(500 + attempt * 500);
        }
        if (!sessionStore.getToken()) {
          const lastError = sessionStore.read().last_error;
          throw new Error(lastError?.data?.message || lastError?.message || 'Failed to obtain Pinterest session');
        }
      } finally {
        sessionLock = null;
      }
    })();

    return sessionLock;
  };

  const request = async (options = {}) => {
    let response = await executeRequest(options);
    if (options.auth && options._retry !== false && isAuthError(response)) {
      await ensureSession(true);
      response = await executeRequest(options);
    }
    return response;
  };

  const buildPinFields = () => `${config.fields.pin},pin.images[236x,345x,736x,1200x,orig],${config.fields.video},storypindata.{has_affiliate_products,page_count,total_video_duration,metadata(),pages_preview}`;

  const isVideoPin = (pinData) => Boolean(
    pinData && (
      pinData.is_video === true ||
      pinData.type === 'video' ||
      (pinData.videos && (Array.isArray(pinData.videos) ? pinData.videos.length : Object.keys(pinData.videos).length)) ||
      Number(pinData.story_pin_data?.total_video_duration) > 0
    ),
  );

  const pickBestImage = (images) => {
    if (!images || typeof images !== 'object') return { url: null, images: {} };
    const mappedImages = Object.fromEntries(
      Object.entries(images)
        .filter(([, value]) => value?.url)
        .map(([key, value]) => [key, { url: value.url, width: value.width || null, height: value.height || null }]),
    );
    const entries = Object.entries(mappedImages);
    if (!entries.length) return { url: null, images: {} };
    const score = (image) => (image.width || 0) * (image.height || 0) || Math.max(image.width || 0, image.height || 0) || 0;
    const best = entries.reduce((currentBest, candidate) => {
      const candidateScore = score(candidate[1]);
      const bestScore = score(currentBest[1]);
      if (candidateScore > bestScore || (candidateScore === bestScore && candidate[0] === 'orig' && currentBest[0] !== 'orig')) {
        return candidate;
      }
      return currentBest;
    })[1];
    return { url: best.url, images: mappedImages };
  };

  const pickBestVideo = (videos) => {
    const videoList = videos?.video_list || videos;
    if (!videoList || typeof videoList !== 'object') return null;
    const preferredKeys = ['V_HLSV4', 'V_HLSV3_MOBILE', 'V_720P', 'V_EXP7', 'V_EXP6', 'V_EXP5', 'V_EXP4', 'V_EXP3'];
    const selected = preferredKeys.map((key) => videoList[key]).find((video) => video?.url) || Object.values(videoList).find((video) => video?.url);
    if (!selected) return null;
    return {
      url: selected.url || null,
      width: selected.width || null,
      height: selected.height || null,
      duration: selected.duration || videos?.duration || null,
      thumbnail: selected.thumbnail || selected.thumbnail_url || null,
    };
  };

  const normalizePin = (pinData) => {
    if (!pinData || typeof pinData !== 'object') return null;
    const image = pickBestImage(pinData.images);
    const creator = pinData.native_creator || pinData.pinner;
    const board = pinData.board;
    const story = pinData.story_pin_data;
    return {
      id: pinData.id ?? null,
      type: pinData.type ?? null,
      title: pinData.title || pinData.grid_title || story?.metadata?.pin_title || null,
      description: pinData.description || pinData.alt_text || null,
      alt: pinData.alt_text ?? null,
      url: pinData.id ? `https://www.pinterest.com/pin/${pinData.id}/` : null,
      link: pinData.link || pinData.tracked_link || null,
      image: image.url,
      images: image.images,
      isVideo: isVideoPin(pinData),
      video: pickBestVideo(pinData.videos),
      story: story ? {
        pageCount: story.page_count ?? null,
        totalVideoDuration: story.total_video_duration ?? null,
        hasAffiliateProducts: story.has_affiliate_products ?? null,
      } : null,
      creator: creator ? {
        id: creator.id ?? null,
        username: creator.username ?? null,
        name: creator.full_name || [creator.first_name, creator.last_name].filter(Boolean).join(' ') || null,
        avatar: creator.image_large_url || creator.image_medium_url || creator.image_small_url || null,
      } : null,
      board: board ? {
        id: board.id ?? null,
        name: board.name ?? null,
        url: board.url ? (board.url.startsWith('http') ? board.url : `https://www.pinterest.com${board.url}`) : null,
      } : null,
      stats: {
        repins: pinData.repin_count ?? null,
        comments: pinData.comment_count ?? null,
      },
      dominantColor: pinData.dominant_color ?? null,
      createdAt: pinData.created_at ?? null,
    };
  };

  const normalizePins = (list) => (Array.isArray(list) ? list : []).map(normalizePin).filter(Boolean);

  const toBuffer = async (input) => {
    if (!input) throw new Error('image is required');
    if (Buffer.isBuffer(input)) return input;
    if (input instanceof Uint8Array) return Buffer.from(input);
    if (typeof input === 'string') {
      if (/^https?:\/\//i.test(input)) {
        const response = await axios().get(input, { responseType: 'arraybuffer', validateStatus: () => true });
        if (response.status < 200 || response.status >= 300) {
          throw new Error(`Failed to fetch image: ${response.status}`);
        }
        return Buffer.from(response.data);
      }
      return fs().readFile(input);
    }
    return toBuffer(input.buffer || input.url || input.path);
  };

  return {
    random: randomEmail,

    async searchPins(query, options = {}) {
      await ensureSession();
      const response = await request({
        path: '/v3/search/pins/',
        method: 'GET',
        auth: true,
        query: {
          query,
          page_size: String(options.page_size ?? 25),
          fields: options.fields || buildPinFields(),
          ...(options.bookmark ? { bookmark: options.bookmark } : {}),
          ...(options.rs ? { rs: options.rs } : {}),
          ...options.query,
        },
      });
      const data = response.data || {};
      const list = Array.isArray(data.data) ? data.data : [];
      return {
        ok: response.ok && data.status === 'success',
        status: response.status,
        endpoint: data.endpoint_name,
        meta: { query, count: list.length, bookmark: data.bookmark || null },
        results: normalizePins(list),
      };
    },

    async searchVideos(query, options = {}) {
      const pageSize = options.page_size ?? 25;
      const fetchSize = options.fetch_size || Math.max(pageSize, 25);
      const maxScanned = options.max_scanned ?? Math.max(fetchSize * 4, 100);
      const results = [];
      let bookmark = options.bookmark || null;
      let scanned = 0;
      let lastResponse = null;

      for (let page = 0; page < 10 && results.length < pageSize && scanned < maxScanned; page += 1) {
        const response = await this.searchPins(query, {
          ...options,
          page_size: fetchSize,
          bookmark: bookmark || undefined,
          rs: options.rs ?? 'content_type_filter',
          query: { format: options.format ?? 'video', ...options.query },
        });
        lastResponse = response;
        if (!response.ok) {
          return {
            ok: response.ok,
            status: response.status,
            endpoint: response.endpoint,
            meta: { query, count: results.length, scanned, bookmark: response.meta?.bookmark || bookmark || null },
            results,
          };
        }
        const batch = Array.isArray(response.results) ? response.results : [];
        scanned += response.meta?.count || batch.length;
        results.push(...batch.filter((pinData) => pinData?.isVideo));
        bookmark = response.meta?.bookmark || null;
        if (!batch.length || !bookmark) break;
      }

      const limited = results.slice(0, pageSize);
      return {
        ok: lastResponse ? lastResponse.ok : false,
        status: lastResponse?.status ?? null,
        endpoint: lastResponse?.endpoint,
        meta: {
          query,
          count: limited.length,
          scanned,
          bookmark: bookmark || null,
        },
        results: limited,
      };
    },

    async lensSearch(image, options = {}) {
      await ensureSession();
      const formData = new (FormData())();
      [
        ['camera_type', options.camera_type ?? 0],
        ['source_type', options.source_type ?? 0],
        ['video_autoplay_disabled', options.video_autoplay_disabled ?? 0],
        ['fields', options.fields || buildPinFields()],
        ['search_type', options.search_type ?? 0],
        ['page_size', options.page_size ?? 12],
        ['crop_source', options.crop_source ?? 5],
        ['x', options.x],
        ['y', options.y],
        ['w', options.w],
        ['h', options.h],
        ['url', options.url],
      ].forEach(([key, value]) => {
        if (value != null) formData.append(key, String(value));
      });
      formData.append('image', await toBuffer(image), {
        filename: options.filename || 'image.jpg',
        contentType: options.contentType || 'image/jpeg',
      });

      const response = await request({
        path: '/v3/visual_search/lens/search/',
        method: 'POST',
        auth: true,
        data: formData,
        headers: formData.getHeaders(),
      });
      const data = response.data || {};
      const list = Array.isArray(data.data) ? data.data : [];
      return {
        ok: response.ok && data.status === 'success',
        status: response.status,
        endpoint: data.endpoint_name,
        meta: {
          count: list.length,
          bookmark: data.bookmark || null,
          url: data.url || null,
          imageSignature: data.image_signature || null,
          searchIdentifier: data.search_identifier || null,
          isSingleProminentObject: data.is_single_prominent_object ?? null,
          visualObjects: (data.visual_objects || []).map((object) => ({
            label: object.label ?? null,
            labelId: object.label_id ?? null,
            score: object.score ?? null,
            x: object.x ?? null,
            y: object.y ?? null,
            w: object.w ?? null,
            h: object.h ?? null,
            detection: object.detection ?? null,
          })),
        },
        results: normalizePins(list),
      };
    },
  };
})();

export default $;
export const pinterest = $;
