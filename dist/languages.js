// スペイン語・台湾華語のサンプル、熟語辞書、解析エントリーポイント
const languages = {
  es: {
    name: 'スペイン語',
    sample:
      'La lectura abre la puerta a nuevas ideas.\n' +
      'Mis amigos me dan buenos consejos.\n' +
      'Estoy aprendiendo español porque quiero viajar a España.\n' +
      'A pesar de la lluvia, salimos a pasear.',
    tip: 'スペイン語では主語が省略されることがあります。動詞の活用（人称・時制）、迂言表現（ir a / tener que / estar + 現在分詞）、gustar型の語順（I + V + S）に注目しましょう。',
    idioms: [
      ['abre la puerta a', '〜への道を開く', 'La lectura abre la puerta a nuevas ideas.'],
      ['a pesar de', '〜にもかかわらず', 'A pesar de la lluvia, salimos a pasear.'],
      ['tener en cuenta', '〜を考慮に入れる', 'Debemos tener en cuenta su opinión.'],
      ['darse cuenta de', '〜に気づく', 'Es importante darse cuenta de los errores.'],
      ['de vez en cuando', 'ときどき', 'Leo novelas de vez en cuando.'],
      ['por eso', 'そのため・だから', 'Llueve; por eso me quedo en casa.'],
      ['sin embargo', 'しかしながら', 'Es difícil; sin embargo, quiero intentarlo.'],
      ['echar de menos', '〜を恋しく思う', 'Voy a echar de menos a mi familia.'],
      ['poco a poco', '少しずつ', 'Aprendo español poco a poco.'],
      ['gracias a', '〜のおかげで', 'Gracias a ti, entiendo mejor.'],
      ['llevar a cabo', '実行する・遂行する', 'Queremos llevar a cabo el proyecto.'],
      ['vale la pena', '〜する価値がある', 'Vale la pena leer este libro.'],
      ['tener ganas de', '〜したい気がする', 'Tengo ganas de viajar a México.'],
      ['hacer falta', '必要である・足りない', 'Hace falta practicar todos los días.'],
      ['estar de acuerdo', '賛成する・同意する', 'Estoy de acuerdo contigo.'],
      ['por supuesto', 'もちろん', 'Por supuesto, puedo ayudarte.'],
      ['en realidad', '実際には・実は', 'En realidad, no es tan difícil.'],
      ['de hecho', '実際・事実上', 'De hecho, ya terminé el informe.'],
      ['en cambio', 'それに対して・一方で', 'Me gusta el café; en cambio, prefiero el té por la noche.'],
      ['por lo tanto', 'したがって', 'No dormí bien; por lo tanto, estoy cansado.'],
      ['al final', '結局・最後に', 'Al final decidimos quedarnos en casa.'],
      ['a menudo', 'しばしば・よく', 'Vamos a menudo a la biblioteca.'],
      ['a veces', 'ときどき', 'A veces estudio por la mañana.'],
      ['de repente', '突然・急に', 'De repente empezó a llover.'],
      ['por fin', 'ついに・やっと', 'Por fin llegamos a la estación.'],
      ['tener que', '〜しなければならない（義務）', 'Tengo que terminar este trabajo hoy.'],
      ['hay que', '〜する必要がある（一般的義務）', 'Hay que estudiar con paciencia.'],
      ['acabar de', '〜したばかりである', 'Acabo de llegar a casa.'],
      ['volver a', '再び〜する', 'Quiero volver a leer esta novela.'],
      ['dejar de', '〜するのをやめる', 'Dejó de llover hace una hora.'],
      ['en vez de', '〜の代わりに', 'En vez de salir, vimos una película.'],
      ['a través de', '〜を通して', 'Aprendí mucho a través de la lectura.'],
      ['por ejemplo', '例えば', 'Me gustan las frutas, por ejemplo, el mango.'],
      ['es decir', 'つまり・すなわち', 'Es bilingüe, es decir, habla dos idiomas.'],
      ['dar igual', 'どちらでもよい・構わない', 'Me da igual el color.'],
      ['caer bien', '好印象を与える・気が合う', 'Tu amigo me cae muy bien.'],
      ['pasarlo bien', '楽しく過ごす', 'Lo pasamos muy bien en el viaje.'],
    ],
    known: {
      'La lectura abre la puerta a nuevas ideas.': {
        parts: [['S', 'La lectura'], ['V', 'abre'], ['O', 'la puerta'], ['M', 'a nuevas ideas.']],
        note: 'abre は abrir の直説法現在・3人称単数。「読書は新しい考えへの扉を開く」。a nuevas ideas は puerta を説明します。',
      },
      'Mis amigos me dan buenos consejos.': {
        parts: [['S', 'Mis amigos'], ['I', 'me'], ['V', 'dan'], ['O', 'buenos consejos.']],
        note: 'me は間接目的語「私に」、buenos consejos は直接目的語「よい助言を」。dan は dar の現在・3人称複数です。',
      },
      'Estoy aprendiendo español porque quiero viajar a España.': {
        parts: [['V', 'Estoy aprendiendo'], ['O', 'español'], ['M', 'porque quiero viajar a España.']],
        note: '主語 yo は省略されています。estoy（estar・現在1人称単数）＋ aprendiendo（現在分詞）で進行を表します。porque 以下は理由の従属節です。',
      },
      'A pesar de la lluvia, salimos a pasear.': {
        parts: [['M', 'A pesar de la lluvia,'], ['V', 'salimos'], ['M', 'a pasear.']],
        note: '主語 nosotros/nosotras は省略。salimos は文脈により現在形または点過去形の1人称複数になります。a pesar de は「〜にもかかわらず」。',
      },
    },
  },
  zh: {
    name: '台湾華語',
    sample:
      '我每天都喝一杯咖啡。\n' +
      '這本書讓我學到很多東西。\n' +
      '我已經把作業寫完了。\n' +
      '雖然今天下雨，但是我們還是去圖書館看書。',
    tip: '台湾華語は「主語＋時間・場所・修飾語＋述語＋補語・目的語＋助詞」の語順が軸です。把／被構文、形容詞述語文、結果・可能・様態補語、連動文に注目しましょう。',
    idioms: [
      ['學到', '学んで身につける。「到」は到達・獲得を示す結果補語。', '這本書讓我學到很多東西。'],
      ['已經', 'すでに。文末の「了」と呼応して完了・変化を表します。', '我已經吃飯了。'],
      ['雖然', '〜だけれども。後半に「但是／可是／還是」などを伴います。', '雖然很累，但是我很開心。'],
      ['但是', 'しかし・けれども', '我想去，但是沒有時間。'],
      ['可是', 'しかし・でも（口語で頻出）', '這家店很好吃，可是人很多。'],
      ['還是', '文脈により「それでも・やはり」または選択疑問の「それとも」。', '雖然下雨，我還是想去。'],
      ['因為', '〜なので。「所以」と呼応して原因・結果を示します。', '因為下雨，所以我在家。'],
      ['所以', 'だから・そのため（「因為」とセットでよく使う）', '因為塞車，所以我遲到了。'],
      ['如果', 'もし〜なら。「就／的話」と呼応して仮定条件を表します。', '如果明天天氣好，我們就去爬山。'],
      ['只要', '〜しさえすれば。「就」と呼応して十分条件を示します。', '只要每天練習，就會進步。'],
      ['只有', '〜してはじめて。「才」と呼応して必要条件を示します。', '只有努力學習，才能考好。'],
      ['不但', '〜だけでなく。「而且／也」と呼応します。', '他不但會說中文，而且會說日文。'],
      ['而且', 'そのうえ・しかも', '這家餐廳很便宜，而且很好吃。'],
      ['一邊', '〜しながら。「一邊…一邊…」で並行する動作を表します。', '我一邊聽音樂，一邊看書。'],
      ['除了', '〜以外に。「除了…以外，還／也／都…」で使います。', '除了咖啡以外，我也喜歡喝茶。'],
      ['沒關係', '大丈夫です・気にしないで', '沒關係，我可以等。'],
      ['不好意思', 'すみません・恐縮ですが（台湾で非常に頻出する丁寧表現）', '不好意思，請問捷運站在哪裡？'],
      ['沒問題', '問題ない・大丈夫・了解です', '沒問題，我明天幫你買。'],
      ['加油', '頑張って・応援しています', '明天考試，加油！'],
      ['拜託', 'お願い・どうか（台湾の日常会話でよく使う）', '拜託你幫我看看這句話。'],
      ['請問', 'すみませんが伺います（尋ねるときの丁寧な前置き）', '請問，附近有超商嗎？'],
      ['其實', '実は・実際は', '其實我不太會說台語。'],
      ['原來', 'なるほど・もともと・実は〜だったのか', '原來你是從日本來的。'],
      ['順便', 'ついでに', '我去超商，順便幫你買一杯咖啡。'],
      ['越來越', 'ますます・だんだん〜になる', '我的中文越來越流利了。'],
      ['不得不', '〜せざるを得ない', '因為下雨，我們不得不取消計畫。'],
      ['來不及', '間に合わない（可能補語由来の定型表現）', '快點走，不然會來不及。'],
      ['受不了', '我慢できない・耐えられない', '今天太熱了，我真的受不了。'],
      ['對不起', 'ごめんなさい・申し訳ありません', '對不起，我遲到了。'],
      ['還好', 'まあまあ・幸いにも・それほど悪くない', '今天的考試還好，不算太難。'],
      ['難怪', 'どうりで・なるほど〜なわけだ', '難怪今天這麼冷，原來寒流來了。'],
      ['乾脆', 'いっそのこと・思い切って', '外面雨這麼大，我們乾脆在家吃飯吧。'],
      ['有時候', 'ときどき・あるときは', '我有時候會去夜市吃牛肉麵。'],
      ['的時候', '〜するとき（動詞句・節の後ろに付いて時の副詞節を作る）', '我小時候常去海邊玩。'],
    ],
    known: {
      '我每天都喝一杯咖啡。': {
        parts: [['S', '我'], ['M', '每天都'], ['V', '喝'], ['O', '一杯咖啡。']],
        note: '「私は毎日コーヒーを1杯飲みます」。每天＝毎日、都＝ここでは毎回の動作を示す副詞。杯 はカップで数える量詞です。',
      },
      '這本書讓我學到很多東西。': {
        parts: [['S', '這本書'], ['V', '讓'], ['O', '我'], ['C', '學到很多東西。']],
        note: '「この本から私は多くのことを学べます」。讓＋人＋動詞句の使役構文。C は英語の補語と同一ではなく、使役された人の動作を示す便宜上の表示です。學到 の 到 は獲得の結果を表します。',
      },
      '我已經把作業寫完了。': {
        parts: [['S', '我'], ['M', '已經'], ['B', '把作業'], ['V', '寫'], ['C', '完'], ['A', '了。']],
        note: '「私はもう宿題を書き終えました」。把＋目的語を動詞の前に置く処置構文。完 は結果補語、了 は完了・状況の変化に関わる助詞です。',
      },
      '雖然今天下雨，但是我們還是去圖書館看書。': {
        parts: [['M', '雖然今天下雨，但是'], ['S', '我們'], ['M', '還是'], ['V', '去'], ['O', '圖書館'], ['M', '看書。']],
        note: '「今日は雨ですが、私たちはそれでも図書館へ本を読みに行きます」。雖然…但是… は逆接。去圖書館看書 は連動構文で、看書 は行く目的です。',
      },
    },
  },
};

const esForms = typeof EsAnalyzer !== 'undefined' ? EsAnalyzer.forms : {};

function segmentZh(s) {
  return typeof ZhAnalyzer !== 'undefined' ? ZhAnalyzer.segment(s) : [s];
}

function getZhReading(token, mode) {
  return typeof ZhAnalyzer !== 'undefined' ? ZhAnalyzer.getReading(token, mode) : '';
}

function parseSpanish(t) {
  return EsAnalyzer.analyze(t, languages.es.known);
}

function parseChinese(t) {
  return ZhAnalyzer.analyze(t, languages.zh.known);
}
