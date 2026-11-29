const $ = (s) => document.querySelector(s);
let language = 'en';
let sample =
  'Reading opens the door to new perspectives.\n' +
  'The books we read can make us more thoughtful.\n' +
  'When we come across unfamiliar ideas, we learn to look at the world in a different way.';

let idioms = [
  ['open the door to', '〜への道を開く', 'Learning a language can open the door to new opportunities.'],
  ['opens the door to', '〜への道を開く', 'Reading opens the door to new perspectives.'],
  ['come across', '偶然出会う・見つける', 'I came across an interesting article.'],
  ['look at', '〜を見る・検討する', 'Let’s look at the problem together.'],
  ['in a different way', '違う方法で・違う視点で', 'Try to think about it in a different way.'],
  ['take care of', '〜の世話をする', 'She takes care of her brother.'],
  ['look forward to', '〜を楽しみにする（to の後ろは名詞・動名詞）', 'I look forward to meeting you.'],
  ['in spite of', '〜にもかかわらず', 'They went out in spite of the rain.'],
  ['as a result', '結果として', 'As a result, we changed our plan.'],
  ['because of', '〜が原因で', 'The match was canceled because of the rain.'],
  ['be interested in', '〜に興味がある', 'I want to be interested in new things.'],
  ['pay attention to', '〜に注意を払う', 'Pay attention to the details.'],
  ['give up', '諦める・やめる', 'Never give up.'],
  ['carry out', '実行する', 'They carry out the plan.'],
  ['depend on', '〜による・〜に頼る', 'We depend on each other.'],
];

const roles = {
  S: ['主語', '「誰が・何が」にあたる、文の主役です。'],
  V: ['動詞', '主語の動作や状態を表します。助動詞や時制も確認しましょう。'],
  O: ['目的語', '動作の対象です。「何を・誰に」にあたります。'],
  C: ['補語', '主語や目的語の性質・状態、動作の結果や程度を補います。'],
  M: ['修飾語', '時・場所・方法・理由・従属節など、骨格に情報を加える部分です。'],
  I: ['間接目的語', '動作の受け手。「誰に」にあたります。'],
  P: ['代名詞', '直接・間接目的語または再帰代名詞の候補。動詞の用法と文脈を確認します。'],
  B: ['把＋目的語', '処置の対象を動詞の前に置きます。'],
  A: ['助詞', 'アスペクト（了・過・著）や文末語気（嗎・吧・呢・喔など）を添える要素です。'],
  U: ['未判定', 'ルールと辞書だけでは構造を確定できませんでした。'],
};

const known = {};
known[sample.split('\n')[0]] = [
  ['S', 'Reading'],
  ['V', 'opens'],
  ['O', 'the door'],
  ['M', 'to new perspectives.'],
];
known[sample.split('\n')[1]] = [
  ['S', 'The books we read'],
  ['V', 'can make'],
  ['O', 'us'],
  ['C', 'more thoughtful.'],
];
known[sample.split('\n')[2]] = [
  ['M', 'When we come across unfamiliar ideas,'],
  ['S', 'we'],
  ['V', 'learn'],
  ['O', 'to look at the world in a different way.'],
];

const verbs = new Set(
  'am is are was were be been being have has had do does did can could will would should may might must shall need dare read reads write writes wrote speak speaks learn learns learned work works worked study studies studied live lives lived go goes went gone come comes came see sees saw seen think thinks thought know knows knew find finds found make makes made give gives gave take takes took get gets got want wants wanted like likes liked love loves loved enjoy enjoys enjoyed help helps helped use uses used open opens opened play plays played call calls called consider considers considered keep keeps kept seem seems seemed become becomes became feel feels felt look looks looked turn turns turned stay stays stayed remain remains remained understand understands understood say says said believe believes believed teach teaches taught tell tells told send sends sent bring brings brought show shows showed run runs ran sleep sleeps slept walk walks walked eat eats ate drink drinks drank buy buys bought meet meets met put put let lets allow allows allowed expect expects expected try tries tried start starts started stop stops stopped create creates created change changes changed improve improves improved build builds built'.split(
    ' '
  )
);
const linking = new Set(
  'am is are was were seem seems seemed become becomes became feel feels felt remain remains remained stay stays stayed'.split(' ')
);

function parseEnglish(t) {
  if (known[t]) return { parts: known[t], curated: true };
  let parts = [];
  let rest = t;
  const lead = rest.match(/^(?:When|If|Although|Because|While|After|Before|Since|Unless)\b[^,]+,\s*/i);
  if (lead) {
    parts.push(['M', lead[0].trim()]);
    rest = rest.slice(lead[0].length);
  }
  const w = rest.split(/\s+/);
  let vi = w.findIndex((x) => verbs.has(x.toLowerCase().replace(/[^a-z]/g, '')));
  if (vi < 0) return { parts: [...parts, ['M', rest]], unknown: true };
  if (vi > 0) parts.push(['S', w.slice(0, vi).join(' ')]);
  let end = vi + 1;
  while (
    end < w.length &&
    (verbs.has(w[end].toLowerCase().replace(/[^a-z]/g, '')) ||
      /^(not|never|always|often|usually|really)$/i.test(w[end]))
  ) {
    end++;
  }
  parts.push(['V', w.slice(vi, end).join(' ')]);
  if (end < w.length) {
    let tail = w.slice(end);
    let mi = tail.findIndex((x, i) => i > 0 && /^(in|on|at|with|from|for|during|after|before|by)$/i.test(x));
    const role = /^(in|on|at|with|from|for|during|after|before|by)$/i.test(tail[0])
      ? 'M'
      : linking.has(w[vi].toLowerCase())
      ? 'C'
      : /^(go|goes|went|sleep|sleeps|run|runs|walk|walks|arrived)$/i.test(w[vi])
      ? 'M'
      : 'O';
    parts.push([role, (mi < 0 ? tail : tail.slice(0, mi)).join(' ')]);
    if (mi >= 0) parts.push(['M', tail.slice(mi).join(' ')]);
  }
  return { parts, unknown: vi === 0 };
}

function parse(t) {
  return language === 'es' ? parseSpanish(t) : language === 'zh' ? parseChinese(t) : parseEnglish(t);
}

const englishSample = sample;
const englishIdioms = idioms;

let sentences = [];
let results = [];
let mode = 'structure';

function modal(html) {
  $('#detail').innerHTML = html;
  $('#popup').showModal();
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function roleLabel(roleKey) {
  if (roleKey === 'V' && language === 'zh') return '動詞・述語';
  return roles[roleKey] ? roles[roleKey][0] : roleKey;
}

function matchIdiom(sentence, phrase, lang) {
  if (lang === 'zh') return sentence.includes(phrase);
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(?<![\\p{L}])' + escaped + '(?![\\p{L}])', 'iu').test(sentence);
}

function explain(i) {
  const r = results[i];
  const fallbackNote =
    i === 1 && r.curated
      ? 'The books we read の we read は books を説明する関係節です。make + O + C で「O を C にする」。'
      : r.unknown
      ? '主語や動詞・述語を一部確定できませんでした。命令文・省略文や特殊な語順・未収録語の可能性があります。'
      : r.curated && i === 2
      ? 'When 以下は時を表す副詞節。主節は we learn で、to 不定詞が学ぶ内容を示します。'
      : '主語と動詞・述語を軸に、目的語・補語・修飾語のつながりを確認しましょう。';

  modal(
    `<div class="label">SENTENCE ${String(i + 1).padStart(2, '0')} · ${
      r.curated ? 'サンプル解説' : '自動解析の候補'
    }</div>` +
      `<h2>${esc(sentences[i])}</h2>` +
      r.parts
        .map(
          ([k, t]) =>
            `<div class="detailrow"><b class="${k.toLowerCase()}">${k} ${esc(roleLabel(k))}</b> <span>${esc(
              t
            )}</span></div>`
        )
        .join('') +
      `<p>${esc(r.note || fallbackNote)}</p>` +
      `<p style="color:#8a9385;font-size:11px">${
        r.curated
          ? 'このサンプルでは学習向けに解説を収録しています。'
          : '内蔵辞書・活用ルール・語順規則によるブラウザ内自動解析の候補です。文脈や多義性により解釈が変わる場合があります。'
      }</p>`
  );
}

const ZH_NO_SPACE_BEFORE = /^[，。！？、；：）」』》〉…,.!?;:]/;
const ZH_NO_SPACE_AFTER = /[（「『《〈]$/;

function render() {
  const root = $('#passage');
  root.replaceChildren();
  const readingMode = $('#reading') ? $('#reading').value : 'none';

  results.forEach((r, i) => {
    const row = document.createElement('div');
    row.className = 'sentence';
    const num = document.createElement('span');
    num.className = 'number';
    num.textContent = String(i + 1).padStart(2, '0');
    row.append(num);

    const words = document.createElement('div');
    words.className = 'words';

    r.parts.forEach(([role, txt]) => {
      const ch = document.createElement('span');
      ch.className = 'chunk ' + role.toLowerCase();
      ch.tabIndex = 0;
      ch.setAttribute('role', 'button');
      ch.setAttribute('aria-label', `${roleLabel(role)}：${txt}`);
      ch.onclick = () => explain(i);
      ch.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          explain(i);
        }
      };

      if (language === 'zh') {
        const toks = segmentZh(txt);
        toks.forEach((token, idx) => {
          const reading = getZhReading(token, readingMode);
          if (readingMode !== 'none' && reading) {
            const ruby = document.createElement('ruby');
            ruby.append(document.createTextNode(token));
            const rt = document.createElement('rt');
            rt.textContent = reading;
            ruby.append(rt);
            ch.append(ruby);
          } else {
            ch.append(document.createTextNode(token));
          }
          const nextTok = toks[idx + 1];
          if (nextTok && !ZH_NO_SPACE_BEFORE.test(nextTok) && !ZH_NO_SPACE_AFTER.test(token)) {
            ch.append(document.createTextNode(' '));
          }
        });
      } else {
        ch.append(document.createTextNode(txt));
      }

      const sub = document.createElement('sub');
      sub.textContent = role;
      ch.append(sub);
      words.append(ch, document.createTextNode(' '));
    });

    const found = idioms.filter((d) => matchIdiom(sentences[i], d[0], language));
    if (found.length && $('#idioms').checked) {
      const list = document.createElement('div');
      list.style.cssText = 'font:10px DM Sans,sans-serif;line-height:2;margin-top:8px;color:#93825d';
      found.forEach((d) => {
        const b = document.createElement('button');
        b.className = 'idiom';
        b.textContent = d[0] + ' ↗';
        b.style.marginRight = '14px';
        b.onclick = () =>
          modal(
            `<div class="label">IDIOM / EXPRESSION</div><h2>${esc(d[0])}</h2><p>${esc(
              d[1]
            )}</p><div class="detailrow">${esc(
              d[2]
            )}</div><p>文脈に合わせて意味を確認しましょう。句全体をひとまとまりとして読むのがポイントです。</p>`
          );
        list.append(b);
      });
      words.append(list);
    }

    row.append(words);
    root.append(row);
  });

  $('.reader').classList.toggle('plain', mode === 'plain');
  $('.legend').style.visibility = mode === 'plain' ? 'hidden' : 'visible';
}

function count() {
  const t = $('#input').value;
  $('#count').textContent =
    language === 'zh'
      ? `${t.length.toLocaleString()} / 15,000文字`
      : `${(t.match(/[\p{L}]+/gu) || []).length} words · ${t.length.toLocaleString()} / 15,000文字`;
}

function analyze() {
  const t = $('#input').value.trim();
  if (!t) {
    sentences = [];
    results = [];
    $('#passage').textContent = '文章を入力して「構造を解析する」を押してください。';
    $('#stats').textContent = '';
    $('#status').textContent = '入力待ち';
    return;
  }
  if (!(language === 'zh' ? /[\u3400-\u9fff]/ : /[a-záéíóúüñ]/i).test(t)) {
    sentences = [];
    results = [];
    $('#stats').textContent = '';
    $('#passage').textContent = `選択した言語（${
      language === 'en' ? '英語' : languages[language].name
    }）の文章を入力してください。`;
    $('#status').textContent = '入力を確認';
    return;
  }

  sentences = (t.match(/[^.!?。！？\n]+(?:[.!?。！？]+|$)/g) || [t])
    .map((s) => s.trim())
    .filter(Boolean);
  results = sentences.map(parse);
  render();
  $('#stats').textContent = `${sentences.length} sentences`;
  $('#status').textContent = results.some((r) => r.unknown) ? '要確認の文あり' : '解析完了（候補）';
  try {
    localStorage.setItem('sentence-lens-text-' + language, t);
  } catch {}
}

$('#analyze').onclick = analyze;
$('#sample').onclick = () => {
  $('#input').value = sample;
  count();
  analyze();
};
$('#input').oninput = count;
$('#clear').onclick = () => {
  $('#input').value = '';
  count();
  analyze();
  try {
    localStorage.removeItem('sentence-lens-text-' + language);
  } catch {}
  $('#input').focus();
};
$('#close').onclick = () => $('#popup').close();
$('#popup').onclick = (e) => {
  if (e.target === $('#popup')) $('#popup').close();
};
$('#idioms').onchange = render;
document.querySelectorAll('[data-mode]').forEach((b) => {
  b.onclick = () => {
    mode = b.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('active', x === b));
    render();
  };
});

$('#guide').onclick = () =>
  modal(
    '<div class="label">HOW TO USE</div><h2>言語を選んで、構造を発見。</h2>' +
      '<p>1. 英語・スペイン語・台湾華語から選び、文章を貼り付けて解析します。最大15,000文字です。</p>' +
      '<p>2. 色付きの句をクリックすると、文全体の構造候補と日本語の文法解説が開きます。下線付きの表現は意味・用例を表示します。</p>' +
      '<p>3. スペイン語は主要動詞の現在・点過去・線過去・未来・条件法・接続法・規則語尾推定に加え、迂言表現（ir a / tener que / haber + 過去分詞 / estar + 現在分詞）、受動態、gustar型構文、二重代名詞、従属節・重文に対応します。</p>' +
      '<p>4. 台湾華語は双方向最長一致による単語分割とピンイン／注音符号の自動変換に対応し、把・被構文、使役構文、比較構文（比）、形容詞述語文、結果・可能・様態補語、連動文、アスペクト／文末助詞、複文（雖然…但是／因為…所以など）を解析します。</p>' +
      '<p>スペイン語の I は間接目的語、P は再帰・未確定の代名詞。台湾華語の B は把＋目的語、A は助詞です。U は未判定部分です。</p>' +
      '<p>文章はすべてブラウザ内で処理し、外部サーバーへ送信しません。入力は言語別に端末へ保存され、「クリア」で削除できます。</p>'
  );

const titles = { en: '英文', es: 'スペイン語文', zh: '台湾華語の文章' };
const defaultTip = $('.tip p').textContent;

function switchLanguage(next) {
  try {
    localStorage.setItem('sentence-lens-text-' + language, $('#input').value);
  } catch {}
  language = next;
  sample = language === 'en' ? englishSample : languages[language].sample;
  idioms = language === 'en' ? englishIdioms : languages[language].idioms;
  $('#readingControls').hidden = language !== 'zh';
  $('#passage').lang = language === 'zh' ? 'zh-TW' : language;
  $('#input').lang = language === 'zh' ? 'zh-TW' : language;
  $('#input').placeholder = `ここに${titles[language]}を貼り付けてください…`;
  $('#inputLabel').textContent = titles[language] + 'を入力';
  $('.tip p').textContent = language === 'en' ? defaultTip : languages[language].tip;

  const keys =
    language === 'es'
      ? ['S', 'V', 'O', 'I', 'C', 'M', 'P', 'U']
      : language === 'zh'
      ? ['S', 'V', 'O', 'C', 'M', 'B', 'A', 'U']
      : ['S', 'V', 'O', 'C', 'M'];
  $('.legend').innerHTML = keys
    .map((k) => `<span class="${k.toLowerCase()}">${k} ${roleLabel(k)}</span>`)
    .join('');

  document.querySelectorAll('[data-language]').forEach((b) => {
    const active = b.dataset.language === language;
    b.classList.toggle('selected', active);
    b.setAttribute('aria-pressed', active);
  });
  try {
    $('#input').value = localStorage.getItem('sentence-lens-text-' + language) ?? sample;
    localStorage.setItem('sentence-lens-language', language);
  } catch {
    $('#input').value = sample;
  }
  count();
  analyze();
}

$('#reading').onchange = render;
document.querySelectorAll('[data-language]').forEach((b) => {
  b.onclick = () => switchLanguage(b.dataset.language);
});

let initial = 'es';
try {
  initial = localStorage.getItem('sentence-lens-language') || 'es';
  $('#input').value =
    localStorage.getItem('sentence-lens-text-en') ?? localStorage.getItem('sentence-lens-text') ?? englishSample;
} catch {
  $('#input').value = englishSample;
}
switchLanguage(['en', 'es', 'zh'].includes(initial) ? initial : 'es');
