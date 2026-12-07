import { ENDORSEMENT } from './carePillars.js';

/**
 * 關於我們的文字。頁面（src/pages/about）與伺服器 HTML 的爬蟲備援內容（middleware.ts）共用。
 * 面向（私密保養等）的名稱與說明在 carePillars.ts，營運資訊在 site.ts。
 */
export const ABOUT_HERO = {
  title: '把照顧自己，放回日常裡。',
  description: `LUCISSI CARE 是 ${ENDORSEMENT}。從私密保養、舒適內搭到生理期照護，為妳挑選更自在的日常選擇。`,
};

export const ABOUT_STORY = {
  heading: '從貼近身體的小事，開始照顧自己。',
  paragraphs: [
    '忙碌的生活裡，我們常常把時間留給工作、家人與待辦事項。留給自己的照顧，可以從每天用的護理品、早晨換上的貼身衣物開始。',
    `LUCISSI CARE 是 ${ENDORSEMENT}。我們把私密保養、舒適內搭與生理期照護放在一起，因為它們都貼近身體，也貼近生活。`,
    '我們希望，當妳想多照顧自己一點時，這裡有清楚的方向，也有適合妳的日常選擇。',
  ],
};

export const ABOUT_SELECTION_HEADING = '貼近妳的日常照護';

export const ABOUT_APPROACH_HEADING = '選品，從理解日常開始。';

export const ABOUT_SELECTION_PRINCIPLES = [
  {
    number: '01',
    title: '從日常需求出發',
    description: '清潔、保濕、舒緩，每天的貼身內搭，或是生理期的每一天。我們從實際使用的時刻思考，讓每一件選品都有清楚的位置。',
  },
  {
    number: '02',
    title: '把選擇說清楚',
    description: '護理品的用途與使用方式、衣物的材質與尺寸，都是挑選時值得留意的細節。我們希望陪妳理解差異，再做適合自己的選擇。',
  },
  {
    number: '03',
    title: '尊重每個人的感受',
    description: '每個人的肌膚、身形與生活習慣都不同。照顧自己可以依照當下的需要，找到舒服、願意持續的日常步調。',
  },
];

export const ABOUT_TALK = {
  heading: '讓私密，成為可以自在聊的日常。',
  paragraphs: [
    '關於私密照護、貼身內搭、伸展與保養，或是身體的細微感受，每個人的經驗都值得被好好聽見。',
    '在 LUCISSI Talk，我們從生活裡的小提問出發，分享照護觀念與日常靈感。希望妳在閱讀與交流之間，更了解自己的需要，也更自在地談論自己。',
  ],
};

export const ABOUT_CLOSING = {
  heading: '從今天，多留一點照顧給自己。',
  body: '從一件貼近日常的選品開始，找到屬於妳的舒適步調。',
};

export const ABOUT_BUSINESS_HEADING = '營運與聯絡資訊';
