// 成都盐外 · 霞鹜文楷按需动态字体注入器（v93）
// 首屏不预加载 779 KB 文楷字库，仅在打开明信片、高清纪念卡、回忆册或今昔纪念图导出时按需加载，全局单次去重防重复下载。

const WENKAI_URL = './fonts/yanwai-wenkai.woff?v=83';
let wenkaiState = 'idle'; // 'idle' | 'loading' | 'loaded' | 'failed'
let wenkaiPromise = null;

export function isWenKaiLoaded() {
  return wenkaiState === 'loaded';
}

export function getFontLoaderState() {
  return { state: wenkaiState, url: WENKAI_URL };
}

export async function ensureWenKaiFont() {
  if (wenkaiState === 'loaded') return true;
  if (wenkaiPromise) return wenkaiPromise;

  wenkaiState = 'loading';
  wenkaiPromise = (async () => {
    try {
      if (typeof FontFace !== 'undefined' && typeof document !== 'undefined' && document.fonts) {
        const face = new FontFace('YanwaiWenKai', `url(${WENKAI_URL}) format("woff")`, {
          weight: '400',
          style: 'normal',
          display: 'swap',
        });
        const loaded = await face.load();
        document.fonts.add(loaded);
        wenkaiState = 'loaded';
        return true;
      }
      if (typeof document !== 'undefined' && !document.getElementById('yanwaiWenKaiStyle')) {
        const st = document.createElement('style');
        st.id = 'yanwaiWenKaiStyle';
        st.textContent = `@font-face{font-family:"YanwaiWenKai";src:url("${WENKAI_URL}") format("woff");font-weight:400;font-style:normal;font-display:swap;}`;
        document.head.appendChild(st);
        wenkaiState = 'loaded';
        return true;
      }
      wenkaiState = 'loaded';
      return true;
    } catch (err) {
      wenkaiState = 'failed';
      wenkaiPromise = null;
      console.warn('文楷字体按需加载失败，已自动回退系统楷体：', err?.message || err);
      return false;
    }
  })();

  return wenkaiPromise;
}

if (typeof window !== 'undefined') {
  window.__yanwaiFontLoader = {
    ensureWenKaiFont,
    isWenKaiLoaded,
    getState: getFontLoaderState,
  };
}
