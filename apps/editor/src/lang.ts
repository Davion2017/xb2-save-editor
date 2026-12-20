import { setDataLang, type LANG } from '@xc2/core';

const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('xc2-lang') : null;
export const initialLang: LANG = stored === 'EN' ? 'EN' : 'CN';
setDataLang(initialLang);

export function changeLang(l: LANG) {
  localStorage.setItem('xc2-lang', l);
  location.reload();
}
