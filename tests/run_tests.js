#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const distDir = path.join(__dirname, '..', 'dist');

function loadAnalyzerContext() {
  const ctx = {
    console,
    RegExp,
    Set,
    Map,
    Object,
    Array,
    String,
    Number,
    Boolean,
    Math,
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of ['es-analyzer.js', 'zh-analyzer.js', 'languages.js']) {
    const code = fs.readFileSync(path.join(distDir, file), 'utf8');
    vm.runInContext(code, ctx, { filename: file });
  }
  return ctx;
}

const ctx = loadAnalyzerContext();
const { ZhAnalyzer, parseSpanish, parseChinese, getZhReading } = ctx;

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}\n  ${err.message}`);
  }
}

function rolesOf(res) {
  return res.parts.map(([r]) => r).join('-');
}

function findPart(res, role, substring) {
  return res.parts.some(([r, txt]) => r === role && (!substring || txt.includes(substring)));
}

// ============================================================================
// 1. Pinyin -> Zhuyin Conversion Tests
// ============================================================================
const zhuyinCases = [
  ['wǒ', 'ㄨㄛˇ'],
  ['nǐ', 'ㄋㄧˇ'],
  ['tā', 'ㄊㄚ'],
  ['wǒ men', 'ㄨㄛˇ ˙ㄇㄣ'],
  ['tú shū guǎn', 'ㄊㄨˊ ㄕㄨ ㄍㄨㄢˇ'],
  ['xué dào', 'ㄒㄩㄝˊ ㄉㄠˋ'],
  ['dōng xi', 'ㄉㄨㄥ ˙ㄒㄧ'],
  ['lè sè', 'ㄌㄜˋ ㄙㄜˋ'],
  ['zhī dào', 'ㄓ ㄉㄠˋ'],
  ['chī fàn', 'ㄔ ㄈㄢˋ'],
  ['shì', 'ㄕˋ'],
  ['rì běn', 'ㄖˋ ㄅㄣˇ'],
  ['zì jǐ', 'ㄗˋ ㄐㄧˇ'],
  ['yī bēi', 'ㄧ ㄅㄟ'],
  ['wǔ fàn', 'ㄨˇ ㄈㄢˋ'],
  ['yǔ', 'ㄩˇ'],
  ['yuè', 'ㄩㄝˋ'],
  ['yuán', 'ㄩㄢˊ'],
  ['yún', 'ㄩㄣˊ'],
  ['jù zi', 'ㄐㄩˋ ˙ㄗ'],
  ['qù', 'ㄑㄩˋ'],
  ['xū yào', 'ㄒㄩ ㄧㄠˋ'],
  ['liù', 'ㄌㄧㄡˋ'],
  ['guì', 'ㄍㄨㄟˋ'],
  ['lùn', 'ㄌㄨㄣˋ'],
  ['ér qiě', 'ㄦˊ ㄑㄧㄝˇ'],
  ['lǜ chá', 'ㄌㄩˋ ㄔㄚˊ'],
];

zhuyinCases.forEach(([py, expected]) => {
  test(`pinyinToZhuyin("${py}") === "${expected}"`, () => {
    assert.strictEqual(ZhAnalyzer.pinyinToZhuyin(py), expected);
  });
});

// ============================================================================
// 2. Spanish Analyzer Tests
// ============================================================================
const esTests = [
  ['La lectura abre la puerta a nuevas ideas.', (r) => assert(r.curated && rolesOf(r) === 'S-V-O-M')],
  ['No tengo tiempo.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', 'No'));
    assert(findPart(r, 'V', 'tengo'));
    assert(findPart(r, 'O', 'tiempo'));
    assert(!findPart(r, 'S', 'No'));
  }],
  ['Ayer compré un libro nuevo en Madrid.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', 'Ayer'));
    assert(findPart(r, 'V', 'compré'));
    assert(findPart(r, 'O', 'un libro nuevo'));
    assert(findPart(r, 'M', 'en Madrid'));
  }],
  ['Voy a estudiar español mañana.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Voy a estudiar'));
    assert(findPart(r, 'O', 'español'));
    assert(findPart(r, 'M', 'mañana'));
  }],
  ['Tengo que terminar este trabajo hoy.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Tengo que terminar'));
    assert(findPart(r, 'O', 'este trabajo'));
    assert(findPart(r, 'M', 'hoy'));
  }],
  ['Me gusta mucho el café.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'I', 'Me'));
    assert(findPart(r, 'V', 'gusta'));
    assert(findPart(r, 'M', 'mucho'));
    assert(findPart(r, 'S', 'el café'));
  }],
  ['A mí me encantan las películas japonesas.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'I', 'A mí'));
    assert(findPart(r, 'I', 'me'));
    assert(findPart(r, 'V', 'encantan'));
    assert(findPart(r, 'S', 'las películas japonesas'));
  }],
  ['Mi amigo me lo dio ayer.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', 'Mi amigo'));
    assert(findPart(r, 'I', 'me'));
    assert(findPart(r, 'O', 'lo'));
    assert(findPart(r, 'V', 'dio'));
    assert(findPart(r, 'M', 'ayer'));
  }],
  ['Se lo expliqué claramente.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'I', 'Se'));
    assert(findPart(r, 'O', 'lo'));
    assert(findPart(r, 'V', 'expliqué'));
    assert(findPart(r, 'M', 'claramente'));
  }],
  ['En esta ciudad hay muchos museos.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', 'En esta ciudad'));
    assert(findPart(r, 'V', 'hay'));
    assert(findPart(r, 'O', 'muchos museos'));
  }],
  ['El trabajo es muy difícil.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', 'El trabajo'));
    assert(findPart(r, 'V', 'es'));
    assert(findPart(r, 'C', 'muy difícil'));
  }],
  ['Yo trabajo en una empresa.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', 'Yo'));
    assert(findPart(r, 'V', 'trabajo'));
    assert(findPart(r, 'M', 'en una empresa'));
  }],
  ['El libro que leo es muy interesante.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', 'El libro que leo'));
    assert(findPart(r, 'V', 'es'));
    assert(findPart(r, 'C', 'muy interesante'));
  }],
  ['Hemos hecho todo el trabajo.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Hemos hecho'));
    assert(findPart(r, 'O', 'todo el trabajo'));
  }],
  ['El libro fue escrito por un autor famoso.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', 'El libro'));
    assert(findPart(r, 'V', 'fue escrito'));
    assert(findPart(r, 'M', 'por un autor famoso'));
  }],
  ['¿Dónde vives?', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', '¿Dónde'));
    assert(findPart(r, 'V', 'vives?'));
  }],
  ['¿Por qué estudias español?', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', '¿Por qué'));
    assert(findPart(r, 'V', 'estudias'));
    assert(findPart(r, 'O', 'español?'));
  }],
  ['¿Cuántos años tienes?', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'O', '¿Cuántos años'));
    assert(findPart(r, 'V', 'tienes?'));
  }],
  ['Me gusta el café, pero prefiero el té.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'gusta'));
    assert(findPart(r, 'S', 'el café'));
    assert(findPart(r, 'M', 'pero'));
    assert(findPart(r, 'V', 'prefiero'));
    assert(findPart(r, 'O', 'el té'));
  }],
  ['Estudio español todos los días porque quiero trabajar en México.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Estudio'));
    assert(findPart(r, 'O', 'español'));
    assert(findPart(r, 'M', 'todos los días'));
    assert(findPart(r, 'M', 'porque quiero trabajar en México'));
  }],
  ['Cuando era niño, vivía en México.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', 'Cuando era niño,'));
    assert(findPart(r, 'V', 'vivía'));
    assert(findPart(r, 'M', 'en México'));
  }],
  ['Veo a mi amigo en el parque.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Veo'));
    assert(findPart(r, 'O', 'a mi amigo'));
    assert(findPart(r, 'M', 'en el parque'));
  }],
  ['Doy un libro a mi madre.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Doy'));
    assert(findPart(r, 'O', 'un libro'));
    assert(findPart(r, 'I', 'a mi madre'));
  }],
  ['Investigaron el problema durante meses.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Investigaron'));
    assert(findPart(r, 'O', 'el problema'));
    assert(findPart(r, 'M', 'durante meses'));
  }],
  ['Me llamo Kenji.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'P', 'Me'));
    assert(findPart(r, 'V', 'llamo'));
  }],
  ['Volvimos a ver esa película anoche.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Volvimos a ver'));
    assert(findPart(r, 'O', 'esa película'));
    assert(findPart(r, 'M', 'anoche'));
  }],
  ['Nos quedamos en un hotel cerca de la estación.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'P', 'Nos'));
    assert(findPart(r, 'V', 'quedamos'));
    assert(findPart(r, 'M', 'en un hotel cerca de la estación'));
  }],
  ['Para aprender un idioma, hay que practicar mucho.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', 'Para aprender un idioma,'));
    assert(findPart(r, 'V', 'hay que practicar'));
    assert(findPart(r, 'M', 'mucho'));
  }],
  ['Hace dos años viajé a Perú.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', 'Hace dos años'));
    assert(findPart(r, 'V', 'viajé'));
    assert(findPart(r, 'M', 'a Perú'));
  }],
  ['Estoy en casa ahora.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'V', 'Estoy'));
    assert(findPart(r, 'M', 'en casa ahora'));
  }],
  ['La comida está muy rica.', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', 'La comida'));
    assert(findPart(r, 'V', 'está'));
    assert(findPart(r, 'C', 'muy rica'));
  }],
];

esTests.forEach(([sent, check]) => {
  test(`ES: ${sent}`, () => {
    const res = parseSpanish(sent);
    try {
      check(res);
    } catch (e) {
      throw new Error(`${e.message}\n  Actual parts: ${JSON.stringify(res.parts)}\n  Note: ${res.note}`);
    }
  });
});

// ============================================================================
// 3. Taiwanese Mandarin Analyzer Tests
// ============================================================================
const zhTests = [
  ['我每天都喝一杯咖啡。', (r) => assert(r.curated && rolesOf(r) === 'S-M-V-O')],
  ['這家餐廳的牛肉麵超好吃。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '這家餐廳的牛肉麵'));
    assert(findPart(r, 'M', '超'));
    assert(findPart(r, 'V', '好吃'));
  }],
  ['台北的捷運非常方便。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '台北的捷運'));
    assert(findPart(r, 'M', '非常'));
    assert(findPart(r, 'V', '方便'));
  }],
  ['這道菜太好吃了！', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '這道菜'));
    assert(findPart(r, 'M', '太'));
    assert(findPart(r, 'V', '好吃'));
    assert(findPart(r, 'A', '了！'));
  }],
  ['我把手機忘在教室裡了。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'B', '把手機'));
    assert(findPart(r, 'V', '忘'));
    assert(findPart(r, 'C', '在教室裡'));
    assert(findPart(r, 'A', '了。'));
  }],
  ['我把杯子打破了。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'B', '把杯子'));
    assert(findPart(r, 'V', '打'));
    assert(findPart(r, 'C', '破'));
    assert(findPart(r, 'A', '了。'));
  }],
  ['手機被弟弟弄壞了。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '手機'));
    assert(findPart(r, 'M', '被弟弟'));
    assert(findPart(r, 'V', '弄'));
    assert(findPart(r, 'C', '壞'));
    assert(findPart(r, 'A', '了。'));
  }],
  ['我的雨傘被朋友拿走了。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我的雨傘'));
    assert(findPart(r, 'M', '被朋友'));
    assert(findPart(r, 'V', '拿'));
    assert(findPart(r, 'C', '走'));
    assert(findPart(r, 'A', '了。'));
  }],
  ['這部電影讓我很感動。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '這部電影'));
    assert(findPart(r, 'V', '讓'));
    assert(findPart(r, 'O', '我'));
    assert(findPart(r, 'C', '很感動'));
  }],
  ['老師叫我們每天都要練習發音。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '老師'));
    assert(findPart(r, 'V', '叫'));
    assert(findPart(r, 'O', '我們'));
    assert(findPart(r, 'C', '每天都要練習發音'));
  }],
  ['他在台北工作。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '他'));
    assert(findPart(r, 'M', '在台北'));
    assert(findPart(r, 'V', '工作'));
  }],
  ['我在家。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'V', '在'));
    assert(findPart(r, 'O', '家'));
  }],
  ['我明天要跟朋友去夜市吃飯。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'M', '明天'));
    assert(findPart(r, 'M', '跟朋友'));
    assert(findPart(r, 'V', '去'));
    assert(findPart(r, 'O', '夜市'));
    assert(findPart(r, 'M', '吃飯'));
  }],
  ['他比我高很多。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '他'));
    assert(findPart(r, 'M', '比我'));
    assert(findPart(r, 'V', '高'));
    assert(findPart(r, 'C', '很多'));
  }],
  ['桌子上有一杯咖啡。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', '桌子上'));
    assert(findPart(r, 'V', '有'));
    assert(findPart(r, 'O', '一杯咖啡'));
  }],
  ['我沒有時間。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'V', '沒有'));
    assert(findPart(r, 'O', '時間'));
  }],
  ['我聽得懂中文。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'V', '聽'));
    assert(findPart(r, 'C', '得懂'));
    assert(findPart(r, 'O', '中文'));
  }],
  ['我找不到我的悠遊卡。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'V', '找'));
    assert(findPart(r, 'C', '不到'));
    assert(findPart(r, 'O', '我的悠遊卡'));
  }],
  ['他寫得很清楚。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '他'));
    assert(findPart(r, 'V', '寫'));
    assert(findPart(r, 'C', '得很清楚'));
  }],
  ['你中文說得很好。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '你'));
    assert(findPart(r, 'O', '中文'));
    assert(findPart(r, 'V', '說'));
    assert(findPart(r, 'C', '得很好'));
  }],
  ['這份報告我已經寫完了。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'O', '這份報告'));
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'M', '已經'));
    assert(findPart(r, 'V', '寫'));
    assert(findPart(r, 'C', '完'));
    assert(findPart(r, 'A', '了。'));
  }],
  ['我去過台灣兩次。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'V', '去'));
    assert(findPart(r, 'A', '過'));
    assert(findPart(r, 'O', '台灣'));
    assert(findPart(r, 'C', '兩次'));
  }],
  ['他在台灣工作三年了。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '他'));
    assert(findPart(r, 'M', '在台灣'));
    assert(findPart(r, 'V', '工作'));
    assert(findPart(r, 'C', '三年'));
    assert(findPart(r, 'A', '了。'));
  }],
  ['我是昨天來台灣的。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'V', '是'));
    assert(findPart(r, 'M', '昨天'));
    assert(findPart(r, 'V', '來'));
    assert(findPart(r, 'O', '台灣'));
    assert(findPart(r, 'A', '的。'));
  }],
  ['你喜歡喝珍珠奶茶嗎？', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '你'));
    assert(findPart(r, 'V', '喜歡喝'));
    assert(findPart(r, 'O', '珍珠奶茶'));
    assert(findPart(r, 'A', '嗎？'));
  }],
  ['你喜不喜歡珍珠奶茶？', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '你'));
    assert(findPart(r, 'V', '喜不喜歡'));
    assert(findPart(r, 'O', '珍珠奶茶'));
  }],
  ['因為今天下雨，所以我搭捷運去上班。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', '因為'));
    assert(findPart(r, 'V', '下雨'));
    assert(findPart(r, 'M', '所以'));
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'V', '搭'));
    assert(findPart(r, 'O', '捷運'));
    assert(r.note.includes('因為…所以'));
  }],
  ['如果明天天氣好，我們就去爬山。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', '如果'));
    assert(findPart(r, 'V', '好'));
    assert(findPart(r, 'S', '我們'));
    assert(findPart(r, 'M', '就'));
    assert(r.note.includes('如果'));
  }],
  ['他不但會說中文，而且會說日文。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '他'));
    assert(findPart(r, 'M', '不但'));
    assert(findPart(r, 'V', '會說'));
    assert(findPart(r, 'M', '而且'));
    assert(r.note.includes('不但…而且'));
  }],
  ['雖然這個文法有點複雜，可是多練習就會懂。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', '雖然'));
    assert(findPart(r, 'V', '複雜'));
    assert(findPart(r, 'M', '可是'));
    assert(findPart(r, 'V', '練習'));
    assert(findPart(r, 'M', '就'));
    assert(findPart(r, 'V', '會懂'));
  }],
  ['他正在客廳看電視。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '他'));
    assert(findPart(r, 'M', '正在客廳'));
    assert(findPart(r, 'V', '看電視'));
  }],
  ['這個禮拜六我打算跟同學去淡水看夕陽。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'M', '這個禮拜六'));
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'V', '打算'));
    assert(findPart(r, 'M', '跟同學'));
    assert(findPart(r, 'V', '去'));
    assert(findPart(r, 'O', '淡水'));
    assert(findPart(r, 'M', '看夕陽'));
  }],
  ['這家超商很方便喔！', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '這家超商'));
    assert(findPart(r, 'M', '很'));
    assert(findPart(r, 'V', '方便'));
    assert(findPart(r, 'A', '喔！'));
  }],
  ['我用中文寫信。', (r) => {
    assert(!r.unknown);
    assert(findPart(r, 'S', '我'));
    assert(findPart(r, 'M', '用中文'));
    assert(findPart(r, 'V', '寫'));
    assert(findPart(r, 'O', '信'));
  }],
];

zhTests.forEach(([sent, check]) => {
  test(`ZH: ${sent}`, () => {
    const res = parseChinese(sent);
    try {
      check(res);
    } catch (e) {
      throw new Error(`${e.message}\n  Actual parts: ${JSON.stringify(res.parts)}\n  Note: ${res.note}`);
    }
  });
});

// 台湾標準読みの検証
test('ZH Taiwan readings: 垃圾 / 星期一 / 法國 / 捷運 / 珍珠奶茶 / 常用字フォールバック', () => {
  assert.strictEqual(getZhReading('垃圾', 'pinyin'), 'lèsè');
  assert.strictEqual(getZhReading('垃圾', 'zhuyin'), 'ㄌㄜˋ ㄙㄜˋ');
  assert.strictEqual(getZhReading('星期一', 'pinyin'), 'xīngqíyī');
  assert.strictEqual(getZhReading('法國', 'pinyin'), 'Fàguó');
  assert.strictEqual(getZhReading('捷運', 'zhuyin'), 'ㄐㄧㄝˊ ㄩㄣˋ');
  assert.strictEqual(getZhReading('珍珠奶茶', 'pinyin'), 'zhēnzhūnǎichá');
  assert.strictEqual(getZhReading('。', 'pinyin'), '');
});

// ============================================================================
// 4. App Integration & Mock DOM Regression Tests (EN / ES / ZH / XSS / Storage)
// ============================================================================
test('App.js DOM integration: EN/ES/ZH switching, reading modes, idioms, XSS escaping, clear', () => {
  function makeEl(tag) {
    const el = {
      tagName: tag.toUpperCase(),
      children: [],
      attributes: {},
      dataset: {},
      style: {},
      className: '',
      _text: '',
      _html: '',
      value: '',
      checked: true,
      hidden: false,
      classList: {
        _set: new Set(),
        toggle(c, force) {
          if (force === undefined) {
            if (this._set.has(c)) this._set.delete(c);
            else this._set.add(c);
          } else if (force) this._set.add(c);
          else this._set.delete(c);
        },
        contains(c) {
          return this._set.has(c);
        },
      },
      append(...nodes) {
        this.children.push(...nodes);
      },
      replaceChildren(...nodes) {
        this.children = [...nodes];
      },
      setAttribute(k, v) {
        this.attributes[k] = String(v);
      },
      showModal() {
        this._open = true;
      },
      close() {
        this._open = false;
      },
      focus() {},
    };
    Object.defineProperty(el, 'textContent', {
      get() {
        if (this.children.length) {
          return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
        }
        return this._text;
      },
      set(v) {
        this.children = [];
        this._text = String(v);
      },
    });
    Object.defineProperty(el, 'innerHTML', {
      get() {
        return this._html;
      },
      set(v) {
        this._html = String(v);
      },
    });
    return el;
  }

  const els = {
    '#input': makeEl('textarea'),
    '#passage': makeEl('div'),
    '#stats': makeEl('span'),
    '#status': makeEl('span'),
    '#count': makeEl('span'),
    '#analyze': makeEl('button'),
    '#sample': makeEl('button'),
    '#clear': makeEl('button'),
    '#close': makeEl('button'),
    '#popup': makeEl('dialog'),
    '#detail': makeEl('div'),
    '#idioms': makeEl('input'),
    '#guide': makeEl('button'),
    '#readingControls': makeEl('div'),
    '#reading': makeEl('select'),
    '#inputLabel': makeEl('strong'),
    '.tip p': makeEl('p'),
    '.legend': makeEl('div'),
    '.reader': makeEl('section'),
  };
  els['#reading'].value = 'pinyin';
  els['.tip p'].textContent = 'default tip';

  const langBtns = ['en', 'es', 'zh'].map((l) => {
    const b = makeEl('button');
    b.dataset.language = l;
    return b;
  });
  const modeBtns = ['structure', 'plain'].map((m) => {
    const b = makeEl('button');
    b.dataset.mode = m;
    return b;
  });

  const store = new Map();
  const appCtx = {
    console,
    RegExp,
    Set,
    Map,
    Object,
    Array,
    String,
    Number,
    Boolean,
    Math,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    document: {
      querySelector: (sel) => els[sel] || makeEl('div'),
      querySelectorAll: (sel) => {
        if (sel === '[data-language]') return langBtns;
        if (sel === '[data-mode]') return modeBtns;
        return [];
      },
      createElement: (tag) => makeEl(tag),
      createTextNode: (txt) => ({ nodeType: 3, textContent: String(txt) }),
    },
  };
  appCtx.window = appCtx;
  appCtx.globalThis = appCtx;
  vm.createContext(appCtx);
  for (const file of ['es-analyzer.js', 'zh-analyzer.js', 'languages.js', 'app.js']) {
    const code = fs.readFileSync(path.join(distDir, file), 'utf8');
    vm.runInContext(code, appCtx, { filename: file });
  }

  // ES initial load
  assert.strictEqual(els['#status'].textContent, '解析完了（候補）');
  assert.strictEqual(els['#stats'].textContent, '4 sentences');

  // Switch to ZH and test Zhuyin rendering
  appCtx.switchLanguage('zh');
  assert.strictEqual(els['#readingControls'].hidden, false);
  els['#reading'].value = 'zhuyin';
  els['#input'].value = '這家餐廳的牛肉麵超好吃喔！';
  appCtx.analyze();
  assert.strictEqual(els['#status'].textContent, '解析完了（候補）');
  assert(els['#passage'].textContent.includes('ㄋㄧㄡˊ'));

  // Switch to EN regression check
  appCtx.switchLanguage('en');
  assert.strictEqual(els['#stats'].textContent, '3 sentences');
  assert.strictEqual(els['#status'].textContent, '解析完了（候補）');

  // XSS escaping check in explain modal
  appCtx.switchLanguage('es');
  els['#input'].value = 'Yo leo <script>alert(1)</script> hoy.';
  appCtx.analyze();
  appCtx.explain(0);
  assert(!els['#detail'].innerHTML.includes('<script>'));
  assert(els['#detail'].innerHTML.includes('&lt;script&gt;'));

  // Word boundary idiom check: "por eso" matches whole phrase, not substring
  assert.strictEqual(appCtx.matchIdiom('Llueve; por eso me quedo en casa.', 'por eso', 'es'), true);
  assert.strictEqual(appCtx.matchIdiom('El soporte es bueno.', 'por', 'es'), false);

  // Clear check
  els['#clear'].onclick();
  assert.strictEqual(els['#input'].value, '');
  assert.strictEqual(els['#status'].textContent, '入力待ち');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
