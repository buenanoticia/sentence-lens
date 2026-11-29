// スペイン語 形態素・構文解析エンジン（完全クライアントサイド）
(function (global) {
  'use strict';

  const PERSONS = [
    '1人称単数 (yo)',
    '2人称単数 (tú)',
    '3人称単数 (él/ella/usted)',
    '1人称複数 (nosotros/as)',
    '2人称複数 (vosotros/as)',
    '3人称複数 (ellos/ellas/ustedes)',
  ];

  const SUBJECT_HINTS = [
    'yo',
    'tú',
    'él / ella / usted',
    'nosotros / nosotras',
    'vosotros / vosotras',
    'ellos / ellas / ustedes',
  ];

  // 動詞の型:
  // link = 連結動詞 (C を取る)
  // gustar = gustar型 (I + V + S 語順)
  // intr = 自動詞 (後ろの語句は原則 M)
  // ditr = 授与・伝達動詞 (I + O を取りやすい)
  // aux = 助動詞・法助動詞
  // imp = 非人称動詞 (hay 等)
  // tr = 他動詞 / 一般動詞
  const VERB_META = {};

  function registerMeta(list, kind) {
    list.forEach((v) => {
      VERB_META[v] = kind;
    });
  }

  registerMeta(
    [
      'ser', 'estar', 'parecer', 'resultar', 'permanecer', 'ponerse',
      'volverse', 'hacerse', 'quedarse', 'sentirse', 'convertirse',
    ],
    'link'
  );
  registerMeta(
    [
      'gustar', 'encantar', 'interesar', 'importar', 'faltar', 'sobrar',
      'doler', 'molestar', 'preocupar', 'fascinar', 'aburrir', 'sorprender',
      'convenir', 'bastar', 'apetecer', 'tocar', 'costar', 'quedar',
    ],
    'gustar'
  );
  registerMeta(
    [
      'ir', 'venir', 'llegar', 'salir', 'entrar', 'vivir', 'trabajar',
      'caminar', 'correr', 'dormir', 'viajar', 'nacer', 'morir', 'existir',
      'ocurrir', 'suceder', 'llover', 'nevar', 'crecer', 'volver', 'regresar',
      'descansar', 'sonreír', 'reír', 'llorar', 'participar', 'consistir',
      'depender', 'pertenecer', 'funcionar', 'durar', 'caer', 'volar',
      'nadar', 'pasear', 'charlar', 'conversar', 'asistir', 'acudir',
      'huir', 'escapar', 'desaparecer', 'aparecer', 'surgir', 'andar',
      'caber', 'valer', 'florecer', 'despertarse', 'levantarse', 'acostarse',
      'sentarse', 'ducharse', 'quedarse', 'irse', 'marcharse', 'mudarse',
      'casarse', 'equivocarse', 'quejarse', 'atreverse',
    ],
    'intr'
  );
  registerMeta(
    [
      'dar', 'decir', 'contar', 'mostrar', 'enseñar', 'explicar', 'preguntar',
      'pedir', 'enviar', 'mandar', 'escribir', 'traer', 'llevar', 'comprar',
      'vender', 'prestar', 'devolver', 'ofrecer', 'prometer', 'recomendar',
      'regalar', 'pagar', 'permitir', 'prohibir', 'aconsejar', 'sugerir',
      'comunicar', 'entregar', 'servir', 'contestar', 'responder', 'avisar',
    ],
    'ditr'
  );
  registerMeta(['haber'], 'aux');

  // 活用形辞書: form -> { inf, personIdx, person, tense, kind, ambiguous? }
  const ES_FORMS = Object.create(null);

  function addForms(inf, formsStr, tense, kindOverride) {
    const kind = kindOverride || VERB_META[inf] || 'tr';
    const arr = formsStr.split(' ');
    arr.forEach((f, idx) => {
      if (!f || f === '-') return;
      const key = f.toLowerCase();
      const entry = {
        inf,
        personIdx: idx,
        person: PERSONS[idx] || '',
        tense,
        kind,
      };
      if (!ES_FORMS[key]) {
        ES_FORMS[key] = entry;
      } else if (ES_FORMS[key].inf === inf && ES_FORMS[key].tense !== tense) {
        // 例: salimos (現在/点過去), hablaba (1sg/3sg)
        if (!ES_FORMS[key].altTense) {
          ES_FORMS[key].altTense = tense;
          ES_FORMS[key].altPerson = entry.person;
        }
      }
    });
  }

  function addSingleForm(form, inf, tense, personIdx, kindOverride) {
    const key = form.toLowerCase();
    const kind = kindOverride || VERB_META[inf] || 'tr';
    ES_FORMS[key] = {
      inf,
      personIdx,
      person: personIdx >= 0 ? PERSONS[personIdx] : '非人称',
      tense,
      kind,
    };
  }

  // 主要不規則・高頻度動詞の主要時制を登録
  // --- ser ---
  addForms('ser', 'soy eres es somos sois son', '直説法現在', 'link');
  addForms('ser', 'fui fuiste fue fuimos fuisteis fueron', '直説法点過去', 'link');
  addForms('ser', 'era eras era éramos erais eran', '直説法線過去', 'link');
  addForms('ser', 'seré serás será seremos seréis serán', '直説法未来', 'link');
  addForms('ser', 'sería serías sería seríamos seríais serían', '条件法現在', 'link');
  addForms('ser', 'sea seas sea seamos seáis sean', '接続法現在', 'link');
  addForms('ser', 'fuera fueras fuera fuéramos fuerais fueran', '接続法過去', 'link');
  addForms('ser', 'fuese fueses fuese fuésemos fueseis fuesen', '接続法過去', 'link');

  // --- estar ---
  addForms('estar', 'estoy estás está estamos estáis están', '直説法現在', 'link');
  addForms('estar', 'estuve estuviste estuvo estuvimos estuvisteis estuvieron', '直説法点過去', 'link');
  addForms('estar', 'estaba estabas estaba estábamos estabais estaban', '直説法線過去', 'link');
  addForms('estar', 'estaré estarás estará estaremos estaréis estarán', '直説法未来', 'link');
  addForms('estar', 'estaría estarías estaría estaríamos estaríais estarían', '条件法現在', 'link');
  addForms('estar', 'esté estés esté estemos estéis estén', '接続法現在', 'link');
  addForms('estar', 'estuviera estuvieras estuviera estuviéramos estuvierais estuvieran', '接続法過去', 'link');

  // --- haber ---
  addForms('haber', 'he has ha hemos habéis han', '直説法現在', 'aux');
  addForms('haber', 'hube hubiste hubo hubimos hubisteis hubieron', '直説法点過去', 'aux');
  addForms('haber', 'había habías había habíamos habíais habían', '直説法線過去', 'aux');
  addForms('haber', 'habré habrás habrá habremos habréis habrán', '直説法未来', 'aux');
  addForms('haber', 'habría habrías habría habríamos habríais habrían', '条件法現在', 'aux');
  addForms('haber', 'haya hayas haya hayamos hayáis hayan', '接続法現在', 'aux');
  addForms('haber', 'hubiera hubieras hubiera hubiéramos hubierais hubieran', '接続法過去', 'aux');
  addSingleForm('hay', 'haber', '直説法現在（非人称・存在）', -1, 'imp');

  // --- ir ---
  addForms('ir', 'voy vas va vamos vais van', '直説法現在', 'intr');
  addForms('ir', 'iba ibas iba íbamos ibais iban', '直説法線過去', 'intr');
  addForms('ir', 'iré irás irá iremos iréis irán', '直説法未来', 'intr');
  addForms('ir', 'iría irías iría iríamos iríais irían', '条件法現在', 'intr');
  addForms('ir', 'vaya vayas vaya vayamos vayáis vayan', '接続法現在', 'intr');
  addSingleForm('ve', 'ir', '命令法（tú）', 1, 'intr');
  addSingleForm('vámonos', 'irse', '命令法（nosotros・再帰）', 3, 'intr');

  // --- tener ---
  addForms('tener', 'tengo tienes tiene tenemos tenéis tienen', '直説法現在');
  addForms('tener', 'tuve tuviste tuvo tuvimos tuvisteis tuvieron', '直説法点過去');
  addForms('tener', 'tenía tenías tenía teníamos teníais tenían', '直説法線過去');
  addForms('tener', 'tendré tendrás tendrá tendremos tendréis tendrán', '直説法未来');
  addForms('tener', 'tendría tendrías tendría tendríamos tendríais tendrían', '条件法現在');
  addForms('tener', 'tenga tengas tenga tengamos tengáis tengan', '接続法現在');
  addForms('tener', 'tuviera tuvieras tuviera tuviéramos tuvierais tuvieran', '接続法過去');
  addSingleForm('ten', 'tener', '命令法（tú）', 1);

  // --- hacer ---
  addForms('hacer', 'hago haces hace hacemos hacéis hacen', '直説法現在');
  addForms('hacer', 'hice hiciste hizo hicimos hicisteis hicieron', '直説法点過去');
  addForms('hacer', 'hacía hacías hacía hacíamos hacíais hacían', '直説法線過去');
  addForms('hacer', 'haré harás hará haremos haréis harán', '直説法未来');
  addForms('hacer', 'haría harías haría haríamos haríais harían', '条件法現在');
  addForms('hacer', 'haga hagas haga hagamos hagáis hagan', '接続法現在');
  addForms('hacer', 'hiciera hicieras hiciera hiciéramos hicierais hicieran', '接続法過去');
  addSingleForm('haz', 'hacer', '命令法（tú）', 1);

  // --- poder ---
  addForms('poder', 'puedo puedes puede podemos podéis pueden', '直説法現在');
  addForms('poder', 'pude pudiste pudo pudimos pudisteis pudieron', '直説法点過去');
  addForms('poder', 'podía podías podía podíamos podíais podían', '直説法線過去');
  addForms('poder', 'podré podrás podrá podremos podréis podrán', '直説法未来');
  addForms('poder', 'podría podrías podría podríamos podríais podrían', '条件法現在');
  addForms('poder', 'pueda puedas pueda podamos podáis puedan', '接続法現在');
  addForms('poder', 'pudiera pudieras pudiera pudiéramos pudierais pudieran', '接続法過去');

  // --- querer ---
  addForms('querer', 'quiero quieres quiere queremos queréis quieren', '直説法現在');
  addForms('querer', 'quise quisiste quiso quisimos quisisteis quisieron', '直説法点過去');
  addForms('querer', 'quería querías quería queríamos queríais querían', '直説法線過去');
  addForms('querer', 'querré querrás querrá querremos querréis querrán', '直説法未来');
  addForms('querer', 'querría querrías querría querríamos querríais querrían', '条件法現在');
  addForms('querer', 'quiera quieras quiera queramos queráis quieran', '接続法現在');
  addForms('querer', 'quisiera quisieras quisiera quisiéramos quisierais quisieran', '接続法過去');

  // --- decir ---
  addForms('decir', 'digo dices dice decimos decís dicen', '直説法現在', 'ditr');
  addForms('decir', 'dije dijiste dijo dijimos dijisteis dijeron', '直説法点過去', 'ditr');
  addForms('decir', 'decía decías decía decíamos decíais decían', '直説法線過去', 'ditr');
  addForms('decir', 'diré dirás dirá diremos diréis dirán', '直説法未来', 'ditr');
  addForms('decir', 'diría dirías diría diríamos diríais dirían', '条件法現在', 'ditr');
  addForms('decir', 'diga digas diga digamos digáis digan', '接続法現在', 'ditr');
  addForms('decir', 'dijera dijeras dijera dijéramos dijerais dijeran', '接続法過去', 'ditr');
  addSingleForm('di', 'decir', '命令法（tú）', 1, 'ditr');

  // --- dar ---
  addForms('dar', 'doy das da damos dais dan', '直説法現在', 'ditr');
  addForms('dar', 'di diste dio dimos disteis dieron', '直説法点過去', 'ditr');
  addForms('dar', 'daba dabas daba dábamos dabais daban', '直説法線過去', 'ditr');
  addForms('dar', 'daré darás dará daremos daréis darán', '直説法未来', 'ditr');
  addForms('dar', 'daría darías daría daríamos daríais darían', '条件法現在', 'ditr');
  addForms('dar', 'dé des dé demos deis den', '接続法現在', 'ditr');
  addForms('dar', 'diera dieras diera diéramos dierais dieran', '接続法過去', 'ditr');

  // --- ver ---
  addForms('ver', 'veo ves ve vemos veis ven', '直説法現在');
  addForms('ver', 'vi viste vio vimos visteis vieron', '直説法点過去');
  addForms('ver', 'veía veías veía veíamos veíais veían', '直説法線過去');
  addForms('ver', 'veré verás verá veremos veréis verán', '直説法未来');
  addForms('ver', 'vería verías vería veríamos veríais verían', '条件法現在');
  addForms('ver', 'vea veas vea veamos veáis vean', '接続法現在');
  addForms('ver', 'viera vieras viera viéramos vierais vieran', '接続法過去');

  // --- saber ---
  addForms('saber', 'sé sabes sabe sabemos sabéis saben', '直説法現在');
  addForms('saber', 'supe supiste supo supimos supisteis supieron', '直説法点過去');
  addForms('saber', 'sabía sabías sabía sabíamos sabíais sabían', '直説法線過去');
  addForms('saber', 'sabré sabrás sabrá sabremos sabréis sabrán', '直説法未来');
  addForms('saber', 'sabría sabrías sabría sabríamos sabríais sabrían', '条件法現在');
  addForms('saber', 'sepa sepas sepa sepamos sepáis sepan', '接続法現在');
  addForms('saber', 'supiera supieras supiera supiéramos supierais supieran', '接続法過去');

  // --- venir ---
  addForms('venir', 'vengo vienes viene venimos venís vienen', '直説法現在', 'intr');
  addForms('venir', 'vine viniste vino vinimos vinisteis vinieron', '直説法点過去', 'intr');
  addForms('venir', 'venía venías venía veníamos veníais venían', '直説法線過去', 'intr');
  addForms('venir', 'vendré vendrás vendrá vendremos vendréis vendrán', '直説法未来', 'intr');
  addForms('venir', 'vendría vendrías vendría vendríamos vendríais vendrían', '条件法現在', 'intr');
  addForms('venir', 'venga vengas venga vengamos vengáis vengan', '接続法現在', 'intr');
  addForms('venir', 'viniera vinieras viniera viniéramos vinierais vinieran', '接続法過去', 'intr');
  addSingleForm('ven', 'venir', '命令法（tú）', 1, 'intr');

  // --- poner ---
  addForms('poner', 'pongo pones pone ponemos ponéis ponen', '直説法現在');
  addForms('poner', 'puse pusiste puso pusimos pusisteis pusieron', '直説法点過去');
  addForms('poner', 'ponía ponías ponía poníamos poníais ponían', '直説法線過去');
  addForms('poner', 'pondré pondrás pondrá pondremos pondréis pondrán', '直説法未来');
  addForms('poner', 'pondría pondrías pondría pondríamos pondríais pondrían', '条件法現在');
  addForms('poner', 'ponga pongas ponga pongamos pongáis pongan', '接続法現在');
  addForms('poner', 'pusiera pusieras pusiera pusiéramos pusierais pusieran', '接続法過去');
  addSingleForm('pon', 'poner', '命令法（tú）', 1);

  // --- salir ---
  addForms('salir', 'salgo sales sale salimos salís salen', '直説法現在', 'intr');
  addForms('salir', 'salí saliste salió salimos salisteis salieron', '直説法点過去', 'intr');
  addForms('salir', 'salía salías salía salíamos salíais salían', '直説法線過去', 'intr');
  addForms('salir', 'saldré saldrás saldrá saldremos saldréis saldrán', '直説法未来', 'intr');
  addForms('salir', 'saldría saldrías saldría saldríamos saldríais saldrían', '条件法現在', 'intr');
  addForms('salir', 'salga salgas salga salgamos salgáis salgan', '接続法現在', 'intr');
  addSingleForm('sal', 'salir', '命令法（tú）', 1, 'intr');

  // --- traer, caer, oír, conocer, parecer, seguir, pedir, sentir, dormir, morir, leer, creer ---
  addForms('traer', 'traigo traes trae traemos traéis traen', '直説法現在', 'ditr');
  addForms('traer', 'traje trajiste trajo trajimos trajisteis trajeron', '直説法点過去', 'ditr');
  addForms('traer', 'traiga traigas traiga traigamos traigáis traigan', '接続法現在', 'ditr');

  addForms('caer', 'caigo caes cae caemos caéis caen', '直説法現在', 'intr');
  addForms('caer', 'caí caíste cayó caímos caísteis cayeron', '直説法点過去', 'intr');

  addForms('oír', 'oigo oyes oye oímos oís oyen', '直説法現在');
  addForms('oír', 'oí oíste oyó oímos oísteis oyeron', '直説法点過去');

  addForms('conocer', 'conozco conoces conoce conocemos conocéis conocen', '直説法現在');
  addForms('conocer', 'conocí conociste conoció conocimos conocisteis conocieron', '直説法点過去');
  addForms('conocer', 'conozca conozcas conozca conozcamos conozcáis conozcan', '接続法現在');

  addForms('parecer', 'parezco pareces parece parecemos parecéis parecen', '直説法現在', 'link');
  addForms('parecer', 'parecí pareciste pareció parecimos parecisteis parecieron', '直説法点過去', 'link');
  addForms('parecer', 'parecía parecías parecía parecíamos parecíais parecían', '直説法線過去', 'link');
  addForms('parecer', 'parezca parezcas parezca parezcamos parezcáis parezcan', '接続法現在', 'link');

  addForms('leer', 'leo lees lee leemos leéis leen', '直説法現在');
  addForms('leer', 'leí leíste leyó leímos leísteis leyeron', '直説法点過去');
  addForms('leer', 'leía leías leía leíamos leíais leían', '直説法線過去');

  addForms('creer', 'creo crees cree creemos creéis creen', '直説法現在');
  addForms('creer', 'creí creíste creyó creímos creísteis creyeron', '直説法点過去');
  addForms('creer', 'creía creías creía creíamos creíais creían', '直説法線過去');

  // 語幹変化・不規則現在/点過去の頻出動詞を一括展開
  const STEM_VERBS = [
    // [inf, present6, preterite3sg?, preterite3pl?]
    ['pensar', 'pienso piensas piensa pensamos pensáis piensan'],
    ['empezar', 'empiezo empiezas empieza empezamos empezáis empiezan', 'empezó', 'empezaron'],
    ['comenzar', 'comienzo comienzas comienza comenzamos comenzáis comienzan', 'comenzó', 'comenzaron'],
    ['entender', 'entiendo entiendes entiende entendemos entendéis entienden'],
    ['perder', 'pierdo pierdes pierde perdemos perdéis pierden'],
    ['cerrar', 'cierro cierras cierra cerramos cerráis cierran'],
    ['despertar', 'despierto despiertas despierta despertamos despertáis despiertan'],
    ['sentar', 'siento sientas sienta sentamos sentáis sientan'],
    ['recomendar', 'recomiendo recomiendas recomienda recomendamos recomendáis recomiendan'],
    ['defender', 'defiendo defiendes defiende defendemos defendéis defienden'],
    ['encender', 'enciendo enciendes enciende encendemos encendéis encienden'],
    ['encontrar', 'encuentro encuentras encuentra encontramos encontráis encuentran'],
    ['volver', 'vuelvo vuelves vuelve volvemos volvéis vuelven'],
    ['devolver', 'devuelvo devuelves devuelve devolvemos devolvéis devuelven'],
    ['recordar', 'recuerdo recuerdas recuerda recordamos recordáis recuerdan'],
    ['contar', 'cuento cuentas cuenta contamos contáis cuentan'],
    ['mostrar', 'muestro muestras muestra mostramos mostráis muestran'],
    ['probar', 'pruebo pruebas prueba probamos probáis prueban'],
    ['mover', 'muevo mueves mueve movemos movéis mueven'],
    ['costar', 'cuesto cuestas cuesta costamos costáis cuestan'],
    ['doler', 'duelo dueles duele dolemos doléis duelen'],
    ['soler', 'suelo sueles suele solemos soléis suelen'],
    ['soñar', 'sueño sueñas sueña soñamos soñáis sueñan'],
    ['volar', 'vuelo vuelas vuela volamos voláis vuelan'],
    ['almorzar', 'almuerzo almuerzas almuerza almorzamos almorzáis almuerzan'],
    ['acostar', 'acuesto acuestas acuesta acostamos acostáis acuestan'],
    ['resolver', 'resuelvo resuelves resuelve resolvemos resolvéis resuelven'],
    ['jugar', 'juego juegas juega jugamos jugáis juegan', 'jugó', 'jugaron'],
    ['llover', '- - llueve - - -', 'llovió', ''],
    ['nevar', '- - nieva - - -', 'nevó', ''],
    ['pedir', 'pido pides pide pedimos pedís piden', 'pidió', 'pidieron'],
    ['seguir', 'sigo sigues sigue seguimos seguís siguen', 'siguió', 'siguieron'],
    ['conseguir', 'consigo consigues consigue conseguimos conseguís consiguen', 'consiguió', 'consiguieron'],
    ['servir', 'sirvo sirves sirve servimos servís sirven', 'sirvió', 'sirvieron'],
    ['repetir', 'repito repites repite repetimos repetís repiten', 'repitió', 'repitieron'],
    ['vestir', 'visto vistes viste vestimos vestís visten', 'vistió', 'vistieron'],
    ['elegir', 'elijo eliges elige elegimos elegís eligen', 'eligió', 'eligieron'],
    ['reír', 'río ríes ríe reímos reís ríen', 'rio', 'rieron'],
    ['sonreír', 'sonrío sonríes sonríe sonreímos sonreís sonríen', 'sonrio', 'sonrieron'],
    ['sentir', 'siento sientes siente sentimos sentís sienten', 'sintió', 'sintieron'],
    ['preferir', 'prefiero prefieres prefiere preferimos preferís prefieren', 'prefirió', 'prefirieron'],
    ['mentir', 'miento mientes miente mentimos mentís mienten', 'mintió', 'mintieron'],
    ['sugerir', 'sugiero sugieres sugiere sugerimos sugerís sugieren', 'sugirió', 'sugirieron'],
    ['convertir', 'convierto conviertes convierte convertimos convertís convierten', 'convirtió', 'convirtieron'],
    ['divertir', 'divierto diviertes divierte divertimos divertís divierten', 'divirtió', 'divirtieron'],
    ['dormir', 'duermo duermes duerme dormimos dormís duermen', 'durmió', 'durmieron'],
    ['morir', 'muero mueres muere morimos morís mueren', 'murió', 'murieron'],
    ['construir', 'construyo construyes construye construimos construís construyen', 'construyó', 'construyeron'],
    ['incluir', 'incluyo incluyes incluye incluimos incluís incluyen', 'incluyó', 'incluyeron'],
    ['influir', 'influyo influyes influye influimos influís influyen', 'influyó', 'influyeron'],
    ['destruir', 'destruyo destruyes destruye destruimos destruís destruyen', 'destruyó', 'destruyeron'],
    ['huir', 'huyo huyes huye huimos huís huyen', 'huyó', 'huyeron'],
    ['producir', 'produzco produces produce producimos producís producen', 'produjo', 'produjeron'],
    ['conducir', 'conduzco conduces conduce conducimos conducís conducen', 'condujo', 'condujeron'],
    ['traducir', 'traduzco traduces traduce traducimos traducís traducen', 'tradujo', 'tradujeron'],
    ['ofrecer', 'ofrezco ofreces ofrece ofrecemos ofrecéis ofrecen'],
    ['agradecer', 'agradezco agradeces agradece agradecemos agradecéis agradecen'],
    ['permanecer', 'permanezco permaneces permanece permanecemos permanecéis permanecen'],
    ['pertenecer', 'pertenezco perteneces pertenece pertenecemos pertenecéis pertenecen'],
    ['reconocer', 'reconozco reconoces reconoce reconocemos reconocéis reconocen'],
    ['establecer', 'establezco estableces establece establecemos establecéis establecen'],
    ['aparecer', 'aparezco apareces aparece aparecemos aparecéis aparecen'],
    ['desaparecer', 'desaparezco desapareces desaparece desaparecemos desaparecéis desaparecen'],
    ['nacer', 'nazco naces nace nacemos nacéis nacen'],
    ['crecer', 'crezco creces crece crecemos crecéis crecen'],
    ['merecer', 'merezco mereces merece merecemos merecéis merecen'],
    ['mantener', 'mantengo mantienes mantiene mantenemos mantenéis mantienen', 'mantuvo', 'mantuvieron'],
    ['obtener', 'obtengo obtienes obtiene obtenemos obtenéis obtienen', 'obtuvo', 'obtuvieron'],
    ['contener', 'contengo contienes contiene contenemos contenéis contienen', 'contuvo', 'contuvieron'],
    ['suponer', 'supongo supones supone suponemos suponéis suponen', 'supuso', 'supusieron'],
    ['proponer', 'propongo propones propone proponemos proponéis proponen', 'propuso', 'propusieron'],
    ['valer', 'valgo vales vale valemos valéis valen'],
    ['caber', 'quepo cabes cabe cabemos cabéis caben', 'cupo', 'cupieron'],
    ['andar', 'ando andas anda andamos andáis andan', 'anduvo', 'anduvieron'],
  ];

  STEM_VERBS.forEach(([inf, pres, p3s, p3p]) => {
    addForms(inf, pres, '直説法現在');
    if (p3s) addSingleForm(p3s, inf, '直説法点過去', 2);
    if (p3p) addSingleForm(p3p, inf, '直説法点過去', 5);
    // 語幹変化動詞の規則的な点過去・線過去・未来・条件法も自動登録
    const type = inf.slice(-2);
    const stem = inf.slice(0, -2);
    const irregularPret = new Set(['andar', 'caber', 'mantener', 'obtener', 'contener', 'suponer', 'proponer', 'producir', 'conducir', 'traducir']);
    if (type === 'ar') {
      if (!irregularPret.has(inf)) {
        let pret1 = stem + 'é';
        if (stem.endsWith('c')) pret1 = stem.slice(0, -1) + 'qué';
        else if (stem.endsWith('g')) pret1 = stem + 'ué';
        else if (stem.endsWith('z')) pret1 = stem.slice(0, -1) + 'cé';
        addForms(inf, [pret1, stem + 'aste', p3s || stem + 'ó', stem + 'amos', stem + 'asteis', p3p || stem + 'aron'].join(' '), '直説法点過去');
      }
      addForms(inf, [stem + 'aba', stem + 'abas', stem + 'aba', stem + 'ábamos', stem + 'abais', stem + 'aban'].join(' '), '直説法線過去');
      addForms(inf, [inf + 'é', inf + 'ás', inf + 'á', inf + 'emos', inf + 'éis', inf + 'án'].join(' '), '直説法未来');
      addForms(inf, [inf + 'ía', inf + 'ías', inf + 'ía', inf + 'íamos', inf + 'íais', inf + 'ían'].join(' '), '条件法現在');
    } else if (type === 'er' || type === 'ir') {
      if (!irregularPret.has(inf)) {
        addForms(inf, [stem + 'í', stem + 'iste', p3s || stem + 'ió', stem + 'imos', stem + 'isteis', p3p || stem + 'ieron'].join(' '), '直説法点過去');
      }
      addForms(inf, [stem + 'ía', stem + 'ías', stem + 'ía', stem + 'íamos', stem + 'íais', stem + 'ían'].join(' '), '直説法線過去');
      if (!new Set(['mantener', 'obtener', 'contener', 'suponer', 'proponer', 'valer', 'caber']).has(inf)) {
        addForms(inf, [inf + 'é', inf + 'ás', inf + 'á', inf + 'emos', inf + 'éis', inf + 'án'].join(' '), '直説法未来');
        addForms(inf, [inf + 'ía', inf + 'ías', inf + 'ía', inf + 'íamos', inf + 'íais', inf + 'ían'].join(' '), '条件法現在');
      }
    }
  });

  // 高頻度規則動詞の現在・点過去・線過去・未来・条件法を自動展開
  const REGULAR_VERBS = [
    // -ar
    'hablar', 'estudiar', 'trabajar', 'gustar', 'encantar', 'interesar', 'importar',
    'faltar', 'molestar', 'preocupar', 'necesitar', 'llamar', 'llevar', 'llegar',
    'pasar', 'quedar', 'dejar', 'tomar', 'mirar', 'escuchar', 'esperar', 'buscar',
    'encontrar', 'comprar', 'pagar', 'ganar', 'gastar', 'viajar', 'caminar', 'pasear',
    'nadar', 'bailar', 'cantar', 'tocar', 'cocinar', 'desayunar', 'cenar', 'descansar',
    'ayudar', 'enseñar', 'explicar', 'preguntar', 'contestar', 'invitar', 'visitar',
    'mandar', 'enviar', 'usar', 'utilizar', 'crear', 'cambiar', 'mejorar', 'aumentar',
    'terminar', 'acabar', 'continuar', 'intentar', 'lograr', 'tratar', 'decidir',
    'olvidar', 'amar', 'odiar', 'desear', 'disfrutar', 'aprovechar', 'celebrar',
    'participar', 'preparar', 'organizar', 'planear', 'presentar', 'publicar',
    'guardar', 'limpiar', 'lavar', 'duchar', 'arreglar', 'reparar', 'cortar',
    'pintar', 'dibujar', 'grabar', 'sacar', 'entrar', 'bajar', 'parar', 'cruzar',
    'doblar', 'manejar', 'aparcar', 'estacionar', 'alquilar', 'reservar', 'cancelar',
    'confirmar', 'firmar', 'aceptar', 'rechazar', 'evitar', 'notar', 'observar',
    'considerar', 'imaginar', 'opinar', 'dudar', 'confiar', 'respetar', 'admirar',
    'saludar', 'abrazar', 'besar', 'llorar', 'gritar', 'charlar', 'conversar',
    'comunicar', 'informar', 'anunciar', 'avisar', 'aconsejar', 'regalar', 'prestar',
    'devolver', 'robar', 'escapar', 'funcionar', 'durar', 'resultar', 'significar',
    'representar', 'formar', 'desarrollar', 'investigar', 'analizar', 'comparar',
    'practicar', 'repasar', 'memorizar', 'pronunciar', 'apoyar', 'cuidar', 'proteger',
    'salvar', 'curar', 'enfermar', 'engordar', 'adelgazar', 'mudar', 'casar',
    'separar', 'juntar', 'mezclar', 'llenar', 'vaciar', 'tirar', 'empujar', 'levantar',
    'bastar', 'sobrar', 'fascinar', 'quitar', 'pegar', 'colocar', 'instalar', 'conectar',
    'descargar', 'publicar', 'compartir', 'comentar', 'marcar', 'señalar',
    // -er
    'comer', 'beber', 'aprender', 'comprender', 'responder', 'vender', 'correr',
    'deber', 'prometer', 'meter', 'romper', 'temer', 'depender', 'sorprender',
    'esconder', 'toser', 'coser', 'barrer', 'suceder', 'proteger', 'recoger',
    'escoger', 'coger', 'vencer', 'convencer', 'ejercer', 'acceder', 'poseer',
    // -ir
    'vivir', 'escribir', 'abrir', 'recibir', 'subir', 'decidir', 'permitir',
    'prohibir', 'compartir', 'asistir', 'existir', 'insistir', 'consistir',
    'ocurrir', 'descubrir', 'cubrir', 'sufrir', 'cumplir', 'aburrir', 'discutir',
    'dividir', 'unir', 'añadir', 'resumir', 'definir', 'describir', 'inscribir',
    'transmitir', 'admitir', 'emitir', 'omitir', 'partir', 'repartir', 'salir',
    'acudir', 'aplaudir', 'confundir', 'difundir', 'fundir', 'hundir', 'sacudir',
    'surgir', 'exigir', 'dirigir', 'corregir', 'fingir',
  ];

  function conjugateRegular(inf) {
    const type = inf.slice(-2);
    const stem = inf.slice(0, -2);
    if (type === 'ar') {
      const pres = [stem + 'o', stem + 'as', stem + 'a', stem + 'amos', stem + 'áis', stem + 'an'];
      let pret1 = stem + 'é';
      if (stem.endsWith('c')) pret1 = stem.slice(0, -1) + 'qué';
      else if (stem.endsWith('g')) pret1 = stem + 'ué';
      else if (stem.endsWith('z')) pret1 = stem.slice(0, -1) + 'cé';
      const pret = [pret1, stem + 'aste', stem + 'ó', stem + 'amos', stem + 'asteis', stem + 'aron'];
      const imp = [stem + 'aba', stem + 'abas', stem + 'aba', stem + 'ábamos', stem + 'abais', stem + 'aban'];
      const fut = [inf + 'é', inf + 'ás', inf + 'á', inf + 'emos', inf + 'éis', inf + 'án'];
      const cond = [inf + 'ía', inf + 'ías', inf + 'ía', inf + 'íamos', inf + 'íais', inf + 'ían'];
      addForms(inf, pres.join(' '), '直説法現在');
      addForms(inf, pret.join(' '), '直説法点過去');
      addForms(inf, imp.join(' '), '直説法線過去');
      addForms(inf, fut.join(' '), '直説法未来');
      addForms(inf, cond.join(' '), '条件法現在');
    } else if (type === 'er') {
      let p1 = stem + 'o';
      if (stem.endsWith('g')) p1 = stem.slice(0, -1) + 'jo';
      else if (stem.endsWith('c')) p1 = stem.slice(0, -1) + 'zo';
      const pres = [p1, stem + 'es', stem + 'e', stem + 'emos', stem + 'éis', stem + 'en'];
      const pret = [stem + 'í', stem + 'iste', stem + 'ió', stem + 'imos', stem + 'isteis', stem + 'ieron'];
      const imp = [stem + 'ía', stem + 'ías', stem + 'ía', stem + 'íamos', stem + 'íais', stem + 'ían'];
      const fut = [inf + 'é', inf + 'ás', inf + 'á', inf + 'emos', inf + 'éis', inf + 'án'];
      const cond = [inf + 'ía', inf + 'ías', inf + 'ía', inf + 'íamos', inf + 'íais', inf + 'ían'];
      addForms(inf, pres.join(' '), '直説法現在');
      addForms(inf, pret.join(' '), '直説法点過去');
      addForms(inf, imp.join(' '), '直説法線過去');
      addForms(inf, fut.join(' '), '直説法未来');
      addForms(inf, cond.join(' '), '条件法現在');
    } else if (type === 'ir') {
      let p1 = stem + 'o';
      if (stem.endsWith('g')) p1 = stem.slice(0, -1) + 'jo';
      const pres = [p1, stem + 'es', stem + 'e', stem + 'imos', stem + 'ís', stem + 'en'];
      const pret = [stem + 'í', stem + 'iste', stem + 'ió', stem + 'imos', stem + 'isteis', stem + 'ieron'];
      const imp = [stem + 'ía', stem + 'ías', stem + 'ía', stem + 'íamos', stem + 'íais', stem + 'ían'];
      const fut = [inf + 'é', inf + 'ás', inf + 'á', inf + 'emos', inf + 'éis', inf + 'án'];
      const cond = [inf + 'ía', inf + 'ías', inf + 'ía', inf + 'íamos', inf + 'íais', inf + 'ían'];
      addForms(inf, pres.join(' '), '直説法現在');
      addForms(inf, pret.join(' '), '直説法点過去');
      addForms(inf, imp.join(' '), '直説法線過去');
      addForms(inf, fut.join(' '), '直説法未来');
      addForms(inf, cond.join(' '), '条件法現在');
    }
  }

  REGULAR_VERBS.forEach(conjugateRegular);

  // 過去分詞・現在分詞の不規則形
  const IRREGULAR_PARTICIPLES = new Set([
    'hecho', 'dicho', 'escrito', 'visto', 'vuelto', 'abierto', 'cubierto',
    'puesto', 'roto', 'muerto', 'resuelto', 'descubierto', 'devuelto',
    'envuelto', 'frito', 'impreso', 'satisfecho', 'deshecho', 'rehecho',
    'dispuesto', 'propuesto', 'supuesto', 'compuesto', 'previsto', 'inscrito',
    'descrito', 'hecha', 'hechos', 'hechas', 'dicha', 'dichos', 'dichas',
    'escrita', 'escritos', 'escritas', 'vista', 'vistos', 'vistas',
    'abierta', 'abiertos', 'abiertas', 'puesta', 'puestos', 'puestas',
    'rota', 'rotos', 'rotas', 'muerta', 'muertos', 'muertas',
    'resuelta', 'resueltos', 'resueltas', 'descubierta', 'descubiertos', 'descubiertas',
  ]);

  const IRREGULAR_GERUNDS = new Set([
    'yendo', 'diciendo', 'pidiendo', 'durmiendo', 'muriendo', 'siguiendo',
    'consiguiendo', 'sintiendo', 'prefiriendo', 'sirviendo', 'repitiendo',
    'vistiendo', 'eligiendo', 'trayendo', 'cayendo', 'oyendo', 'leyendo',
    'creyendo', 'construyendo', 'incluyendo', 'influyendo', 'huyendo',
    'pudiendo', 'viniendo', 'riendo', 'sonriendo', 'mintiendo', 'divirtiendo',
  ]);

  // 名詞・形容詞・機能語など動詞と誤認しやすい語のガードリスト
  const NON_VERB_WORDS = new Set([
    'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'lo', 'al', 'del',
    'yo', 'tú', 'él', 'ella', 'usted', 'nosotros', 'nosotras', 'vosotros', 'vosotras', 'ellos', 'ellas', 'ustedes',
    'me', 'te', 'se', 'le', 'les', 'nos', 'os', 'mí', 'ti', 'sí', 'conmigo', 'contigo', 'consigo',
    'mi', 'mis', 'tu', 'tus', 'su', 'sus', 'nuestro', 'nuestra', 'nuestros', 'nuestras', 'vuestro', 'vuestra',
    'este', 'esta', 'estos', 'estas', 'esto', 'ese', 'esa', 'esos', 'esas', 'eso', 'aquel', 'aquella', 'aquellos', 'aquellas', 'aquello',
    'que', 'qué', 'quien', 'quién', 'quienes', 'quiénes', 'cual', 'cuál', 'cuales', 'cuáles', 'cuyo', 'cuya', 'donde', 'dónde', 'cuando', 'cuándo', 'como', 'cómo', 'cuanto', 'cuánto', 'cuanta', 'cuánta',
    'y', 'e', 'o', 'u', 'ni', 'pero', 'sino', 'mas', 'porque', 'aunque', 'si', 'mientras', 'pues', 'luego', 'entonces',
    'a', 'ante', 'bajo', 'con', 'contra', 'de', 'desde', 'durante', 'en', 'entre', 'hacia', 'hasta', 'mediante', 'para', 'por', 'según', 'sin', 'sobre', 'tras', 'versus', 'vía',
    'no', 'sí', 'nunca', 'jamás', 'siempre', 'también', 'tampoco', 'ya', 'todavía', 'aún', 'muy', 'mucho', 'mucha', 'muchos', 'muchas', 'poco', 'poca', 'pocos', 'pocas', 'más', 'menos', 'tan', 'tanto', 'tanta', 'bastante', 'demasiado', 'casi', 'apenas', 'solo', 'sólo', 'bien', 'mal', 'mejor', 'peor', 'aquí', 'acá', 'ahí', 'allí', 'allá', 'cerca', 'lejos', 'dentro', 'fuera', 'arriba', 'abajo', 'antes', 'después', 'ahora', 'hoy', 'ayer', 'mañana', 'anoche', 'pronto', 'tarde', 'temprano', 'despacio', 'rápido', 'quizá', 'quizás', 'acaso',
    'nada', 'nadie', 'algo', 'alguien', 'todo', 'toda', 'todos', 'todas', 'cada', 'otro', 'otra', 'otros', 'otras', 'mismo', 'misma', 'mismos', 'mismas', 'algún', 'alguno', 'alguna', 'ningún', 'ninguno', 'ninguna', 'varios', 'varias', 'cualquier', 'cualquiera',
    'día', 'días', 'policía', 'economía', 'tecnología', 'energía', 'compañía', 'categoría', 'teoría', 'filosofía', 'alegría', 'mayoría', 'minoría', 'garantía', 'poesía', 'biología', 'geografía', 'fotografía', 'melodía', 'fantasía', 'ironía', 'armonía', 'tía', 'guía', 'batería', 'librería', 'panadería', 'cafetería', 'secretaría', 'mercancía', 'tontería', 'peluquería', 'enfermería', 'ingeniería', 'pastelería', 'heladería', 'carnicería', 'frutería', 'lavandería', 'guardería',
    'casa', 'vida', 'comida', 'bebida', 'salida', 'entrada', 'llegada', 'llamada', 'parada', 'mirada', 'medida', 'herida', 'caída', 'subida', 'bajada', 'temporada', 'jornada', 'madrugada', 'ensalada', 'empanada', 'portada', 'fachada', 'embajada', 'década', 'espada', 'almohada', 'mermelada', 'limonada', 'naranjada',
    'canción', 'nación', 'estación', 'educación', 'información', 'situación', 'relación', 'acción', 'decisión', 'ocasión', 'opinión', 'reunión', 'atención', 'solución', 'dirección', 'lección', 'habitación', 'conversación', 'tradición', 'condición', 'función', 'versión', 'televisión', 'expresión', 'impresión', 'profesión', 'pasión', 'misión', 'visión', 'región', 'religión', 'razón', 'corazón', 'avión', 'camión', 'botón', 'balcón', 'rincón', 'jabón', 'jamón', 'limón', 'melón', 'salón', 'pantalón', 'cinturón', 'ratón', 'león', 'dragón', 'canciones',
    'café', 'té', 'bebé', 'pie', 'sofá', 'papá', 'mamá', 'sofás', 'menú', 'champú', 'autobús', 'país', 'parís', 'inglés', 'francés', 'japonés', 'portugués', 'alemán', 'español', 'catalán', 'interés', 'estrés', 'mes', 'vez', 'luz', 'voz', 'paz', 'nariz', 'feliz', 'capaz', 'actriz', 'raíz', 'maíz',
    'libro', 'tiempo', 'año', 'mundo', 'ciudad', 'agua', 'mano', 'parte', 'lugar', 'momento', 'problema', 'caso', 'punto', 'forma', 'manera', 'cuerpo', 'ojo', 'cara', 'cabeza', 'palabra', 'nombre', 'número', 'idea', 'historia', 'noche', 'semana', 'hora', 'minuto', 'ejemplo', 'verdad', 'derecho', 'gobierno', 'sistema', 'empresa', 'escuela', 'universidad', 'familia', 'padre', 'madre', 'hijo', 'hija', 'hermano', 'hermana', 'hombre', 'mujer', 'niño', 'niña', 'gente', 'pueblo', 'grupo', 'equipo', 'proyecto', 'plan', 'programa', 'carta', 'película', 'música', 'pan', 'carne', 'pescado', 'fruta', 'coche', 'auto', 'tren', 'calle', 'plaza', 'parque', 'tienda', 'restaurante', 'hotel', 'hospital', 'oficina', 'puerta', 'ventana', 'mesa', 'silla', 'cama', 'dinero', 'precio', 'valor', 'color', 'sol', 'mar', 'río', 'montaña', 'árbol', 'flor', 'perro', 'gato', 'mente', 'alma', 'amor', 'miedo', 'dolor', 'placer', 'suerte', 'éxito', 'error', 'efecto', 'nivel', 'orden', 'cultura', 'naturaleza', 'sociedad', 'realidad', 'verano', 'invierno', 'otoño', 'primavera', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo',
    'bueno', 'buena', 'buenos', 'buenas', 'malo', 'mala', 'grande', 'grandes', 'pequeño', 'pequeña', 'nuevo', 'nueva', 'nuevos', 'nuevas', 'viejo', 'vieja', 'joven', 'largo', 'larga', 'corto', 'corta', 'alto', 'alta', 'bajo', 'baja', 'fácil', 'difícil', 'importante', 'interesante', 'necesario', 'posible', 'imposible', 'feliz', 'triste', 'cansado', 'cansada', 'contento', 'contenta', 'listo', 'lista', 'libre', 'seguro', 'segura', 'claro', 'clara', 'oscuro', 'oscura', 'blanco', 'negro', 'rojo', 'azul', 'verde', 'amarillo', 'caliente', 'frío', 'fría', 'rico', 'rica', 'pobre', 'caro', 'cara', 'barato', 'barata', 'bonito', 'bonita', 'hermoso', 'hermosa', 'feo', 'fea', 'dulce', 'salado', 'picante', 'fuerte', 'débil', 'rápido', 'lento', 'silencioso', 'tranquilo', 'tranquila', 'famoso', 'famosa', 'popular', 'moderno', 'antiguo', 'japonés', 'taiwanés', 'chino', 'mexicano', 'argentino',
  ]);

  // 文脈次第で名詞にも動詞にもなる語（冠詞・所有詞の直後なら名詞とみなす）
  const DETERMINERS = new Set([
    'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'al', 'del',
    'mi', 'mis', 'tu', 'tus', 'su', 'sus', 'nuestro', 'nuestra', 'nuestros', 'nuestras',
    'vuestro', 'vuestra', 'vuestros', 'vuestras',
    'este', 'esta', 'estos', 'estas', 'ese', 'esa', 'esos', 'esas',
    'aquel', 'aquella', 'aquellos', 'aquellas',
    'algún', 'alguno', 'alguna', 'algunos', 'algunas',
    'ningún', 'ninguno', 'ninguna',
    'mucho', 'mucha', 'muchos', 'muchas', 'poco', 'poca', 'pocos', 'pocas',
    'otro', 'otra', 'otros', 'otras', 'todo', 'toda', 'todos', 'todas',
    'cada', 'varios', 'varias', 'bastante', 'bastantes', 'demasiado', 'demasiada',
    'tanto', 'tanta', 'tantos', 'tantas', 'cualquier', 'qué', 'cuál', 'cuánto', 'cuánta', 'cuántos', 'cuántas',
  ]);

  const PREPOSITIONS = new Set([
    'a', 'ante', 'bajo', 'con', 'contra', 'de', 'desde', 'durante', 'en',
    'entre', 'hacia', 'hasta', 'mediante', 'para', 'por', 'según', 'sin', 'sobre', 'tras',
  ]);

  const CLITICS = new Set(['me', 'te', 'se', 'lo', 'la', 'los', 'las', 'le', 'les', 'nos', 'os']);

  const PREVERBAL_ADVERBS = new Set([
    'no', 'nunca', 'jamás', 'tampoco', 'ya', 'todavía', 'aún', 'siempre',
    'también', 'solo', 'sólo', 'casi', 'apenas', 'ni', 'sí', 'quizá', 'quizás',
    'probablemente', 'posiblemente', 'seguramente', 'realmente', 'ciertamente',
    'finalmente', 'normalmente', 'generalmente', 'frecuentemente', 'actualmente',
    'últimamente', 'recientemente', 'inmediatamente', 'pronto', 'luego', 'después',
    'antes', 'ahora', 'hoy', 'ayer', 'mañana', 'anoche', 'entonces', 'aquí', 'allí', 'allá', 'ahí',
  ]);

  const REFLEXIVE_COMMON = new Set([
    'llamar', 'levantar', 'despertar', 'acostar', 'sentar', 'duchar', 'lavar',
    'vestir', 'peinar', 'maquillar', 'quedar', 'ir', 'marchar', 'mudar',
    'casar', 'divorciar', 'enamorar', 'enfadar', 'enojar', 'alegrar', 'preocupar',
    'divertir', 'aburrir', 'cansar', 'sentir', 'poner', 'volver', 'hacer',
    'convertir', 'dar', 'acordar', 'olvidar', 'equivocar', 'quejar', 'atrever',
    'dedicar', 'referir', 'parecer', 'encontrar', 'reunir', 'despedir', 'portar',
    'imaginar', 'fijar', 'enterar', 'acercar', 'alejar', 'detener', 'parar',
    'caer', 'romper', 'abrir', 'cerrar', 'llamar', 'dormir', 'reír', 'burlar',
  ]);

  const MODAL_INF_VERBS = new Set([
    'poder', 'querer', 'deber', 'necesitar', 'soler', 'saber', 'preferir',
    'desear', 'intentar', 'lograr', 'conseguir', 'esperar', 'pensar', 'decidir',
    'elegir', 'evitar', 'odiar', 'amar', 'temer', 'prometer', 'rechazar',
    'procurar', 'pretender', 'recordar', 'olvidar', 'aceptar', 'permitir',
  ]);

  const PREP_PERIPHRASIS = {
    ir: 'a',
    empezar: 'a',
    comenzar: 'a',
    volver: 'a',
    ponerse: 'a',
    poner: 'a',
    echar: 'a',
    llegar: 'a',
    aprender: 'a',
    ayudar: 'a',
    enseñar: 'a',
    invitar: 'a',
    atrever: 'a',
    dedicar: 'a',
    acostumbrar: 'a',
    salir: 'a',
    venir: 'a',
    pasar: 'a',
    tener: 'que',
    haber: 'que',
    acabar: 'de',
    dejar: 'de',
    tratar: 'de',
    terminar: 'de',
    parar: 'de',
    cesar: 'de',
    acordar: 'de',
    olvidar: 'de',
  };

  const GERUND_AUX = new Set(['estar', 'seguir', 'continuar', 'andar', 'llevar', 'ir', 'venir']);

  const SUBORDINATORS = new Set([
    'porque', 'aunque', 'cuando', 'mientras', 'si', 'donde', 'como', 'pues',
  ]);

  const MULTI_SUBORDINATORS = [
    ['antes', 'de', 'que'],
    ['después', 'de', 'que'],
    ['para', 'que'],
    ['sin', 'que'],
    ['hasta', 'que'],
    ['desde', 'que'],
    ['siempre', 'que'],
    ['ya', 'que'],
    ['puesto', 'que'],
    ['dado', 'que'],
    ['a', 'pesar', 'de', 'que'],
    ['a', 'pesar', 'de'],
    ['a', 'menos', 'que'],
    ['con', 'tal', 'de', 'que'],
    ['en', 'cuanto'],
    ['tan', 'pronto', 'como'],
    ['sin', 'embargo'],
    ['por', 'eso'],
    ['por', 'lo', 'tanto'],
    ['en', 'cambio'],
    ['de', 'hecho'],
    ['en', 'realidad'],
    ['por', 'ejemplo'],
    ['por', 'supuesto'],
    ['gracias', 'a'],
    ['debido', 'a'],
    ['a', 'causa', 'de'],
    ['en', 'vez', 'de'],
    ['en', 'lugar', 'de'],
    ['además', 'de'],
    ['aparte', 'de'],
    ['respecto', 'a'],
    ['en', 'cuanto', 'a'],
  ];

  const QUESTION_WORDS = new Set([
    'qué', 'quién', 'quiénes', 'dónde', 'adónde', 'cuándo', 'cómo',
    'cuánto', 'cuánta', 'cuántos', 'cuántas', 'cuál', 'cuáles',
  ]);

  const WEATHER_NOUNS = new Set([
    'frío', 'calor', 'viento', 'sol', 'fresco', 'buen', 'mal', 'mucho', 'poco',
  ]);

  const TIME_UNITS = new Set([
    'segundo', 'segundos', 'minuto', 'minutos', 'hora', 'horas',
    'día', 'días', 'semana', 'semanas', 'mes', 'meses', 'año', 'años',
    'tiempo', 'rato', 'siglo', 'siglos', 'poco', 'mucho',
  ]);

  // 接尾辞による規則動詞のフォールバック推定
  function inferVerbBySuffix(rawWord) {
    const w = rawWord.toLowerCase();
    if (w.length < 4 || NON_VERB_WORDS.has(w)) return null;
    if (/(ción|sión|dad|tad|miento|mento|ista|ismo|aje|ura|eza|anza|encia|ancia|ble|oso|osa|ivo|iva|al|ar|er|ir)$/i.test(w)) {
      return null;
    }

    const rules = [
      // 条件法
      [/^(.+)(ar|er|ir)íamos$/, (m) => ({ inf: m[1] + m[2], tense: '条件法現在', personIdx: 3 })],
      [/^(.+)(ar|er|ir)íais$/, (m) => ({ inf: m[1] + m[2], tense: '条件法現在', personIdx: 4 })],
      [/^(.+)(ar|er|ir)ían$/, (m) => ({ inf: m[1] + m[2], tense: '条件法現在', personIdx: 5 })],
      [/^(.+)(ar|er|ir)ías$/, (m) => ({ inf: m[1] + m[2], tense: '条件法現在', personIdx: 1 })],
      [/^(.+)(ar|er|ir)ía$/, (m) => ({ inf: m[1] + m[2], tense: '条件法現在', personIdx: 2 })],
      // 未来
      [/^(.+)(ar|er|ir)emos$/, (m) => ({ inf: m[1] + m[2], tense: '直説法未来', personIdx: 3 })],
      [/^(.+)(ar|er|ir)éis$/, (m) => ({ inf: m[1] + m[2], tense: '直説法未来', personIdx: 4 })],
      [/^(.+)(ar|er|ir)án$/, (m) => ({ inf: m[1] + m[2], tense: '直説法未来', personIdx: 5 })],
      [/^(.+)(ar|er|ir)ás$/, (m) => ({ inf: m[1] + m[2], tense: '直説法未来', personIdx: 1 })],
      [/^(.+)(ar|er|ir)á$/, (m) => ({ inf: m[1] + m[2], tense: '直説法未来', personIdx: 2 })],
      [/^(.+)(ar|er|ir)é$/, (m) => ({ inf: m[1] + m[2], tense: '直説法未来', personIdx: 0 })],
      // 線過去 -ar
      [/^(.+)ábamos$/, (m) => ({ inf: m[1] + 'ar', tense: '直説法線過去', personIdx: 3 })],
      [/^(.+)abais$/, (m) => ({ inf: m[1] + 'ar', tense: '直説法線過去', personIdx: 4 })],
      [/^(.+)aban$/, (m) => ({ inf: m[1] + 'ar', tense: '直説法線過去', personIdx: 5 })],
      [/^(.+)abas$/, (m) => ({ inf: m[1] + 'ar', tense: '直説法線過去', personIdx: 1 })],
      [/^(.+)aba$/, (m) => ({ inf: m[1] + 'ar', tense: '直説法線過去', personIdx: 2 })],
      // 点過去
      [/^(.+)asteis$/, (m) => ({ inf: m[1] + 'ar', tense: '直説法点過去', personIdx: 4 })],
      [/^(.+)isteis$/, (m) => ({ inf: m[1] + 'er/ir', tense: '直説法点過去', personIdx: 4 })],
      [/^(.+)aron$/, (m) => ({ inf: m[1] + 'ar', tense: '直説法点過去', personIdx: 5 })],
      [/^(.+)ieron$/, (m) => ({ inf: m[1] + 'er/ir', tense: '直説法点過去', personIdx: 5 })],
      [/^(.+)aste$/, (m) => ({ inf: m[1] + 'ar', tense: '直説法点過去', personIdx: 1 })],
      [/^(.+)iste$/, (m) => ({ inf: m[1] + 'er/ir', tense: '直説法点過去', personIdx: 1 })],
      [/^(.+)ió$/, (m) => ({ inf: m[1] + 'er/ir', tense: '直説法点過去', personIdx: 2 })],
      [/^(.+)ó$/, (m) => (m[1].length >= 2 && !/(ci|si|r|n|l)$/.test(m[1]) ? { inf: m[1] + 'ar', tense: '直説法点過去', personIdx: 2 } : null)],
      // 接続法過去
      [/^(.+)áramos$/, (m) => ({ inf: m[1] + 'ar', tense: '接続法過去', personIdx: 3 })],
      [/^(.+)iéramos$/, (m) => ({ inf: m[1] + 'er/ir', tense: '接続法過去', personIdx: 3 })],
      [/^(.+)aran$/, (m) => ({ inf: m[1] + 'ar', tense: '接続法過去', personIdx: 5 })],
      [/^(.+)ieran$/, (m) => ({ inf: m[1] + 'er/ir', tense: '接続法過去', personIdx: 5 })],
      [/^(.+)aras$/, (m) => ({ inf: m[1] + 'ar', tense: '接続法過去', personIdx: 1 })],
      [/^(.+)ieras$/, (m) => ({ inf: m[1] + 'er/ir', tense: '接続法過去', personIdx: 1 })],
      // 線過去 -er/-ir
      [/^(.+)íamos$/, (m) => ({ inf: m[1] + 'er/ir', tense: '直説法線過去', personIdx: 3 })],
      [/^(.+)íais$/, (m) => ({ inf: m[1] + 'er/ir', tense: '直説法線過去', personIdx: 4 })],
      [/^(.+)ían$/, (m) => ({ inf: m[1] + 'er/ir', tense: '直説法線過去', personIdx: 5 })],
      [/^(.+)ías$/, (m) => ({ inf: m[1] + 'er/ir', tense: '直説法線過去', personIdx: 1 })],
      // 現在形の高信頼語尾
      [/^(.+)amos$/, (m) => (m[1].length >= 2 ? { inf: m[1] + 'ar', tense: '直説法現在', personIdx: 3 } : null)],
      [/^(.+)emos$/, (m) => (m[1].length >= 2 ? { inf: m[1] + 'er', tense: '直説法現在', personIdx: 3 } : null)],
      [/^(.+)imos$/, (m) => (m[1].length >= 2 ? { inf: m[1] + 'ir', tense: '直説法現在', personIdx: 3 } : null)],
      [/^(.+)áis$/, (m) => (m[1].length >= 2 ? { inf: m[1] + 'ar', tense: '直説法現在', personIdx: 4 } : null)],
      [/^(.+)éis$/, (m) => (m[1].length >= 2 ? { inf: m[1] + 'er', tense: '直説法現在', personIdx: 4 } : null)],
    ];

    for (const [re, build] of rules) {
      const m = w.match(re);
      if (m && m[1].length >= 2) {
        const res = build(m);
        if (res) {
          return {
            inf: res.inf,
            personIdx: res.personIdx,
            person: PERSONS[res.personIdx],
            tense: res.tense,
            kind: 'tr',
            inferred: true,
          };
        }
      }
    }
    return null;
  }

  function lookupVerb(word) {
    if (!word) return null;
    const lower = word.toLowerCase();
    if (NON_VERB_WORDS.has(lower)) return null;
    if (ES_FORMS[lower]) return ES_FORMS[lower];
    return inferVerbBySuffix(lower);
  }

  function isInfinitive(word) {
    if (!word) return false;
    const w = word.toLowerCase();
    if (NON_VERB_WORDS.has(w)) return false;
    // 不定詞 + 接語代名詞 (hacerlo, decirme, levantarse, dárselo 等)
    if (/(ar|er|ir|ír)(me|te|se|lo|la|los|las|le|les|nos|os){1,2}$/i.test(w) && w.length >= 5) {
      return true;
    }
    // 通常の不定詞（名詞を除外）
    if (/(ar|er|ir|ír)$/i.test(w) && w.length >= 2) {
      const nounAr = new Set([
        'lugar', 'mar', 'bar', 'par', 'hogar', 'altar', 'azúcar', 'collar', 'dólar',
        'ejemplar', 'familiar', 'militar', 'paladar', 'pilar', 'popular', 'regular',
        'similar', 'solar', 'taller', 'mujer', 'chofer', 'placer', 'poder', 'saber',
        'deber', 'ser', 'ayer', 'líder', 'cáncer', 'carácter', 'suéter', 'porvenir',
        'venir', 'decir', 'vivir', 'sentir', 'martir', 'mártir', 'zafiro',
      ]);
      if (nounAr.has(w)) return false;
      return true;
    }
    return false;
  }

  function isGerund(word) {
    if (!word) return false;
    const w = word.toLowerCase();
    if (IRREGULAR_GERUNDS.has(w)) return true;
    // 接語つき現在分詞 (haciéndolo, levantándose 等)
    if (/(ándo|iéndo|yéndo)(me|te|se|lo|la|los|las|le|les|nos|os){1,2}$/i.test(w)) return true;
    if (/(ando|iendo|yendo)$/i.test(w) && w.length >= 5 && !/^(cuando|cuándo|bando|mando|blando|comando|fernando|orlando|armando|dividendo|estupendo|tremendo|leyendo)$/i.test(w)) {
      return true;
    }
    return false;
  }

  function isParticiple(word) {
    if (!word) return false;
    const w = word.toLowerCase();
    if (IRREGULAR_PARTICIPLES.has(w)) return true;
    if (/(ado|ada|ados|adas|ido|ida|idos|idas)$/i.test(w) && w.length >= 4 && !NON_VERB_WORDS.has(w)) {
      return true;
    }
    return false;
  }

  // トークン化と自然なスペイン語文字列への再結合
  function tokenizeEs(text) {
    return text.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*|[^\p{L}\p{N}\s]+/gu) || [];
  }

  function joinEs(tokens) {
    let out = '';
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const prev = tokens[i - 1];
      const isClosePunct = /^[.,!?;:)\]}»"'…]+$/.test(tok);
      const prevIsOpenPunct = prev && /^[¿¡(\[{«"']+$/.test(prev);
      if (i > 0 && !isClosePunct && !prevIsOpenPunct) {
        out += ' ';
      }
      out += tok;
    }
    return out;
  }

  function isWord(tok) {
    return /^[\p{L}]/u.test(tok);
  }

  function matchMultiAt(tokens, idx, patterns) {
    for (const pat of patterns) {
      if (idx + pat.length > tokens.length) continue;
      let ok = true;
      for (let j = 0; j < pat.length; j++) {
        if ((tokens[idx + j] || '').toLowerCase() !== pat[j]) {
          ok = false;
          break;
        }
      }
      if (ok) return pat.length;
    }
    return 0;
  }

  // 節内で主述動詞の位置を探す（関係節・冠詞直後の名詞・前置詞句内を回避）
  function findMainVerbIndex(tokens, startIdx) {
    let best = -1;
    let inRelative = false;

    for (let i = startIdx; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!isWord(tok)) {
        if (tok === ',') inRelative = false;
        continue;
      }
      const lower = tok.toLowerCase();
      const prev = i > startIdx ? tokens[i - 1].toLowerCase() : '';
      const prev2 = i > startIdx + 1 ? tokens[i - 2].toLowerCase() : '';

      // 関係詞の検出: 名詞の後ろの que / quien / donde / cuyo は関係節を開始
      if (/^(que|quien|quienes|donde|cuyo|cuya|cuyos|cuyas)$/.test(lower) && i > startIdx) {
        // ただし "tener que", "hay que" は除外
        if (!/^(tengo|tienes|tiene|tenemos|tenéis|tienen|tuve|tuvo|tenía|tendré|hay|había|hubo)$/.test(prev)) {
          inRelative = true;
          continue;
        }
      }

      // 冠詞・所有詞・指示詞の直後は名詞・形容詞（例: el trabajo, mi camino, un estado）
      if (DETERMINERS.has(prev)) continue;
      // 前置詞の直後も動詞ではない（例: de trabajo, en casa, por ejemplo）
      if (PREPOSITIONS.has(prev)) continue;
      // "hace + 時間" が文頭にある場合、後ろに本動詞があればスキップ
      if (lower === 'hace' && i === startIdx) {
        const next1 = (tokens[i + 1] || '').toLowerCase();
        const next2 = (tokens[i + 2] || '').toLowerCase();
        if (TIME_UNITS.has(next1) || TIME_UNITS.has(next2) || /^\d+$/.test(next1) || /^(un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|mucho|poco|varios|algunos)$/.test(next1)) {
          // 後ろに別の動詞があるか確認
          let laterVerb = false;
          for (let k = i + 2; k < tokens.length; k++) {
            if (isWord(tokens[k]) && lookupVerb(tokens[k])) {
              laterVerb = true;
              break;
            }
          }
          if (laterVerb) continue;
        }
      }

      const info = lookupVerb(tok);
      if (!info) continue;

      // 関係節内の動詞は一旦スキップして主節動詞を優先する（主節動詞が見つからなければ後で採用）
      if (inRelative) {
        if (best < 0) best = i;
        inRelative = false; // 1つ動詞を抜けたら主節に戻った可能性が高い
        continue;
      }

      // 前が "como" で先頭（例: Como llueve, ...）はすでに leading clause で処理済み
      // "para" は接続詞・前置詞と衝突するため、後ろに不定詞や名詞が来て別の動詞があればスキップ
      if (lower === 'para' || lower === 'sobre' || lower === 'entre' || lower === 'como') {
        continue;
      }
      // "siempre" や "muy" の直後に来る形容詞の誤認を防ぐ
      if (prev === 'muy' || prev === 'más' || prev === 'tan') continue;
      // "a + 人" の直後に続く名詞（例: a mi padre）はすでに prev=mi で除外
      if (prev2 === 'un' && /^(gran|buen|mal)$/.test(prev)) continue;

      return i;
    }
    return best;
  }

  // 動詞句の終端（複合時制・進行形・迂言法・法助動詞+不定詞）を伸ばす
  function extendVerbPhrase(tokens, vIdx, vInfo) {
    let end = vIdx + 1;
    let notes = [];
    let effectiveKind = vInfo.kind;
    let effectiveInf = vInfo.inf;
    let isPassive = false;

    // 最大3段階の連鎖（例: voy a poder estudiar, he estado trabajando, tengo que empezar a leer）
    let curInf = vInfo.inf;
    for (let step = 0; step < 3 && end < tokens.length; step++) {
      const next = tokens[end];
      if (!next || !isWord(next)) break;
      const nextLow = next.toLowerCase();

      // 1. haber + 過去分詞 (完了形)
      if (curInf === 'haber' && vInfo.kind !== 'imp' && isParticiple(next)) {
        end++;
        notes.push('完了形（haber + 過去分詞）');
        if (nextLow === 'sido') effectiveKind = 'link';
        else if (nextLow === 'estado') {
          effectiveKind = 'link';
          curInf = 'estar';
          continue;
        } else if (nextLow === 'podido') {
          curInf = 'poder';
          continue;
        } else if (nextLow === 'querido') {
          curInf = 'querer';
          continue;
        } else if (nextLow === 'tenido') {
          curInf = 'tener';
          continue;
        } else if (nextLow === 'ido') {
          curInf = 'ir';
          effectiveKind = 'intr';
          continue;
        } else {
          effectiveKind = 'tr';
        }
        break;
      }

      // 2. ser + 過去分詞 (受動態)
      if (curInf === 'ser' && isParticiple(next)) {
        // 後ろに "por ..." があるか、動詞由来の過去分詞なら受動態
        end++;
        isPassive = true;
        effectiveKind = 'intr';
        notes.push('受動態（ser + 過去分詞）');
        break;
      }

      // 3. estar / seguir / continuar / llevar + 現在分詞 (進行・継続)
      if (GERUND_AUX.has(curInf) && isGerund(next)) {
        end++;
        notes.push(curInf === 'estar' ? '進行形（estar + 現在分詞）' : `継続表現（${curInf} + 現在分詞）`);
        effectiveKind = 'tr';
        // 現在分詞が自動詞か簡易チェック
        if (/^(yendo|viniendo|viviendo|trabajando|caminando|corriendo|durmiendo|viajando|lloviendo|paseando)$/i.test(nextLow)) {
          effectiveKind = 'intr';
        }
        break;
      }

      // 4. 前置詞/que 迂言法 (ir a + inf, tener que + inf, hay que + inf, acabar de + inf, volver a + inf 等)
      const expectedPrep = PREP_PERIPHRASIS[curInf];
      if (expectedPrep && nextLow === expectedPrep && tokens[end + 1] && isInfinitive(tokens[end + 1])) {
        const infTok = tokens[end + 1].toLowerCase();
        const baseInf = infTok.replace(/(me|te|se|lo|la|los|las|le|les|nos|os){1,2}$/i, '');
        end += 2;
        if (curInf === 'ir' && expectedPrep === 'a') notes.push('近接未来（ir a + 不定詞）');
        else if (curInf === 'tener' && expectedPrep === 'que') notes.push('義務（tener que + 不定詞）');
        else if (curInf === 'haber' && expectedPrep === 'que') notes.push('一般的義務（hay que + 不定詞）');
        else if (curInf === 'acabar' && expectedPrep === 'de') notes.push('直近完了（acabar de + 不定詞）');
        else if (curInf === 'volver' && expectedPrep === 'a') notes.push('反復（volver a + 不定詞）');
        else notes.push(`動詞迂言表現（${curInf} ${expectedPrep} + 不定詞）`);

        effectiveInf = baseInf;
        effectiveKind = VERB_META[baseInf] || 'tr';
        curInf = baseInf;
        continue;
      }

      // 5. 法助動詞 + 不定詞 (poder / querer / deber / necesitar / soler / preferir 等)
      if (MODAL_INF_VERBS.has(curInf) && isInfinitive(next)) {
        const baseInf = nextLow.replace(/(me|te|se|lo|la|los|las|le|les|nos|os){1,2}$/i, '');
        end++;
        notes.push(`助動詞的用法（${curInf} + 不定詞）`);
        effectiveInf = baseInf;
        effectiveKind = VERB_META[baseInf] || 'tr';
        curInf = baseInf;
        continue;
      }

      break;
    }

    return { end, notes, effectiveKind, effectiveInf, isPassive };
  }

  // 単一節を解析して parts + notes を返す
  function parseSingleClause(tokens) {
    if (!tokens.length) return { parts: [], notes: [], verbFound: false };

    const parts = [];
    const notes = [];
    let cursor = 0;

    // 先頭の開き記号 (¿ ¡) を保持
    let leadingOpenPunct = [];
    while (cursor < tokens.length && /^[¿¡«"'(]+$/.test(tokens[cursor])) {
      leadingOpenPunct.push(tokens[cursor]);
      cursor++;
    }

    // 1. 節頭の従属接続詞・副詞句（カンマまで）を M として切り出す
    const commaIdx = tokens.indexOf(',', cursor);
    if (commaIdx > cursor) {
      const firstLow = (tokens[cursor] || '').toLowerCase();
      const multiLen = matchMultiAt(tokens, cursor, MULTI_SUBORDINATORS);
      const isLeadMod =
        multiLen > 0 ||
        SUBORDINATORS.has(firstLow) ||
        PREPOSITIONS.has(firstLow) ||
        PREVERBAL_ADVERBS.has(firstLow) ||
        firstLow === 'al' ||
        firstLow === 'hace';

      if (isLeadMod) {
        // カンマの後ろに動詞があることを確認（なければ単なる並列など）
        if (findMainVerbIndex(tokens, commaIdx + 1) >= 0) {
          const leadSlice = [...leadingOpenPunct, ...tokens.slice(cursor, commaIdx + 1)];
          leadingOpenPunct = [];
          parts.push(['M', joinEs(leadSlice)]);
          if (SUBORDINATORS.has(firstLow)) {
            notes.push(`文頭の「${tokens[cursor]}」以下は副詞節（M）です。`);
          }
          cursor = commaIdx + 1;
        }
      }
    }

    // 2. 等位接続詞が節頭にある場合 (pero, y, o, sino, ni, aunque, porque, cuando, mientras, si)
    if (cursor < tokens.length) {
      const multiLen = matchMultiAt(tokens, cursor, MULTI_SUBORDINATORS);
      const firstLow = (tokens[cursor] || '').toLowerCase();
      if (multiLen > 0 && findMainVerbIndex(tokens, cursor + multiLen) >= 0) {
        const slice = [...leadingOpenPunct, ...tokens.slice(cursor, cursor + multiLen)];
        leadingOpenPunct = [];
        parts.push(['M', joinEs(slice)]);
        cursor += multiLen;
      } else if (/^(pero|sino|y|e|o|u|ni|porque|aunque|cuando|mientras|si|pues|entonces|luego)$/.test(firstLow) && findMainVerbIndex(tokens, cursor + 1) >= 0) {
        const slice = [...leadingOpenPunct, tokens[cursor]];
        leadingOpenPunct = [];
        parts.push(['M', joinEs(slice)]);
        cursor += 1;
      }
    }

    // 3. 疑問詞・感嘆詞が先頭にある場合 (¿Dónde, ¿Por qué, ¿Qué, ¿Quién, ¿Cómo, ¿Cuándo...)
    let qWordRole = null;
    if (cursor < tokens.length) {
      const w0 = (tokens[cursor] || '').toLowerCase();
      const w1 = (tokens[cursor + 1] || '').toLowerCase();
      if (w0 === 'por' && w1 === 'qué') {
        parts.push(['M', joinEs([...leadingOpenPunct, tokens[cursor], tokens[cursor + 1]])]);
        leadingOpenPunct = [];
        cursor += 2;
      } else if (PREPOSITIONS.has(w0) && QUESTION_WORDS.has(w1)) {
        parts.push(['M', joinEs([...leadingOpenPunct, tokens[cursor], tokens[cursor + 1]])]);
        leadingOpenPunct = [];
        cursor += 2;
      } else if (QUESTION_WORDS.has(w0)) {
        if (w0 === 'quién' || w0 === 'quiénes') qWordRole = 'S';
        else if (w0 === 'qué' || w0 === 'cuál' || w0 === 'cuáles') {
          qWordRole = 'O';
        } else {
          qWordRole = 'M';
        }
        // "Qué + 名詞" / "Cuántos + 名詞" はまとめる
        let qEnd = cursor + 1;
        if (
          /^(qué|cuánto|cuánta|cuántos|cuántas)$/.test(w0) &&
          tokens[qEnd] &&
          isWord(tokens[qEnd]) &&
          !lookupVerb(tokens[qEnd]) &&
          !CLITICS.has(tokens[qEnd].toLowerCase()) &&
          !PREVERBAL_ADVERBS.has(tokens[qEnd].toLowerCase())
        ) {
          qEnd++;
          if (/^(cuánto|cuánta|cuántos|cuántas)$/.test(w0)) qWordRole = 'O';
        }
        parts.push([qWordRole, joinEs([...leadingOpenPunct, ...tokens.slice(cursor, qEnd)])]);
        leadingOpenPunct = [];
        cursor = qEnd;
      }
    }

    // 4. 本動詞を探す
    const vIdx = findMainVerbIndex(tokens, cursor);
    if (vIdx < 0) {
      const rem = [...leadingOpenPunct, ...tokens.slice(cursor)];
      return { parts: rem.length ? [...parts, ['U', joinEs(rem)]] : parts, notes, verbFound: false };
    }

    const vTok = tokens[vIdx];
    const vInfo = lookupVerb(vTok);

    // 5. 動詞の前のトークン群を [先頭副詞/前置詞句 M] + [主語 S または A+人 I] + [否定・副詞 M] + [接語代名詞 I/O/P] に分解
    let pre = tokens.slice(cursor, vIdx);

    // 5a. 動詞直前の接語代名詞を後ろから抽出
    const clitics = [];
    while (pre.length && CLITICS.has(pre[pre.length - 1].toLowerCase())) {
      clitics.unshift(pre.pop());
    }

    // 5b. 接語・動詞の直前にある否定語・副詞 (no, nunca, ya, también, siempre, todavía, tampoco 等) を抽出
    const preVerbMods = [];
    while (pre.length && PREVERBAL_ADVERBS.has(pre[pre.length - 1].toLowerCase())) {
      preVerbMods.unshift(pre.pop());
    }

    // 5c. pre の先頭にある単独の時間・場所副詞 (Ayer, Hoy, Mañana, Siempre, Nunca, Aquí...) や "Hace X años" を分離
    const leadMods = [];
    while (pre.length) {
      const firstLow = pre[0].toLowerCase();
      // "Todos los días" / "Cada día" / "Esta mañana" / "El año pasado"
      if (
        pre.length >= 3 &&
        firstLow === 'todos' &&
        (pre[1].toLowerCase() === 'los' || pre[1].toLowerCase() === 'las') &&
        TIME_UNITS.has(pre[2].toLowerCase())
      ) {
        leadMods.push(...pre.splice(0, 3));
        continue;
      }
      if (
        pre.length >= 2 &&
        /^(cada|esta|este|ese|esa)$/.test(firstLow) &&
        /^(día|noche|mañana|tarde|semana|mes|año|vez|verano|invierno)$/.test(pre[1].toLowerCase())
      ) {
        leadMods.push(...pre.splice(0, 2));
        continue;
      }
      if (pre.length >= 3 && firstLow === 'hace' && (TIME_UNITS.has(pre[1].toLowerCase()) || TIME_UNITS.has(pre[2].toLowerCase()))) {
        leadMods.push(...pre.splice(0, 3));
        continue;
      }
      if (PREVERBAL_ADVERBS.has(firstLow)) {
        leadMods.push(pre.shift());
        continue;
      }
      break;
    }

    if (leadMods.length) {
      parts.push(['M', joinEs([...leadingOpenPunct, ...leadMods])]);
      leadingOpenPunct = [];
    }

    // 5d. 残った pre は主語 S か、gustar型などの "A mí / A Juan" (I)、あるいは前置詞句 (M)
    let hasExplicitSubject = qWordRole === 'S';
    if (pre.length) {
      const preFirstLow = pre[0].toLowerCase();
      const joinedPre = joinEs([...leadingOpenPunct, ...pre]);
      leadingOpenPunct = [];
      if (preFirstLow === 'a' && (vInfo.kind === 'gustar' || clitics.length > 0)) {
        parts.push(['I', joinedPre]);
      } else if (PREPOSITIONS.has(preFirstLow)) {
        parts.push(['M', joinedPre]);
      } else {
        parts.push(['S', joinedPre]);
        hasExplicitSubject = true;
      }
    }

    if (preVerbMods.length) {
      parts.push(['M', joinEs([...leadingOpenPunct, ...preVerbMods])]);
      leadingOpenPunct = [];
    }

    // 6. 動詞句の拡張（複合時制・進行形・迂言表現・受動態）
    const vp = extendVerbPhrase(tokens, vIdx, vInfo);
    const vTokens = [...leadingOpenPunct, ...tokens.slice(vIdx, vp.end)];
    leadingOpenPunct = [];

    // 7. 動詞の後ろのトークン列を取得（末尾の句読点を一時分離して扱いやすくする）
    let after = tokens.slice(vp.end);
    let endPunct = [];
    while (after.length && /^[.,!?;:…]+$/.test(after[after.length - 1])) {
      endPunct.unshift(after.pop());
    }

    // 接語代名詞の役割を文脈から高精度に判定
    // quedar は 1・2人称や後ろが前置詞句（quedarse en casa）の場合は再帰動詞であり gustar 型ではない
    const isQuedarReflexive =
      vInfo.inf === 'quedar' &&
      (vInfo.personIdx !== 2 && vInfo.personIdx !== 5 ||
        (after.length > 0 && PREPOSITIONS.has(after[0].toLowerCase())));

    const isGustarLike =
      vInfo.kind === 'gustar' &&
      !isQuedarReflexive &&
      (vInfo.personIdx === 2 || vInfo.personIdx === 5);

    const hasPostObjectCandidate =
      after.length > 0 &&
      !PREPOSITIONS.has((after[0] || '').toLowerCase()) &&
      !SUBORDINATORS.has((after[0] || '').toLowerCase());

    if (clitics.length === 2) {
      // 二重接語 (me lo, te la, se lo, nos los 等): 1つ目 = I, 2つ目 = O
      parts.push(['I', clitics[0]]);
      parts.push(['O', clitics[1]]);
      notes.push(`二重代名詞（${clitics[0]}＝間接目的語 I、${clitics[1]}＝直接目的語 O）です。`);
    } else if (clitics.length === 1) {
      const c = clitics[0];
      const cl = c.toLowerCase();
      if (cl === 'le' || cl === 'les') {
        parts.push(['I', c]);
      } else if (cl === 'lo' || cl === 'la' || cl === 'los' || cl === 'las') {
        parts.push(['O', c]);
      } else if (isGustarLike) {
        parts.push(['I', c]);
      } else if (vInfo.kind === 'ditr' && hasPostObjectCandidate) {
        parts.push(['I', c]);
      } else if (REFLEXIVE_COMMON.has(vInfo.inf)) {
        parts.push(['P', c]);
        notes.push(`「${c} ${vTok}」は再帰・代名動詞の用法です。`);
      } else {
        parts.push(['P', c]);
        notes.push(`「${c}」は直接目的語・間接目的語・再帰代名詞のいずれかの働きを持ちます。`);
      }
    }

    // 動詞句を出力（後続がなければ末尾句読点を動詞に付ける）
    if (!after.length && endPunct.length) {
      parts.push(['V', joinEs([...vTokens, ...endPunct])]);
      endPunct = [];
    } else {
      parts.push(['V', joinEs(vTokens)]);
    }

    // 8. 動詞の後ろの要素を分解 (O / C / I / S(gustar) / M / 従属節)
    if (after.length) {
      const postParts = splitPostVerbal(after, {
        kind: isQuedarReflexive ? 'intr' : vp.effectiveKind,
        inf: vp.effectiveInf,
        baseInf: vInfo.inf,
        isGustar: isGustarLike,
        isPassive: vp.isPassive,
        isImpersonal: vInfo.kind === 'imp',
      });

      // 最後のパートに末尾句読点を結合
      if (endPunct.length && postParts.length) {
        postParts[postParts.length - 1][1] = joinEs([postParts[postParts.length - 1][1], ...endPunct]);
      }
      postParts.forEach((p) => {
        if (p[0] === 'S') hasExplicitSubject = true;
        parts.push(p);
      });
    }

    // 日本語文法ノートの組み立て
    const tenseText = vInfo.altTense ? `${vInfo.tense}（または${vInfo.altTense}）` : vInfo.tense;
    const personText = vInfo.person ? `・${vInfo.person}` : '';
    const inferMark = vInfo.inferred ? '（語尾からの推定）' : '';
    notes.unshift(`${vTok} → ${vInfo.inf}：${tenseText}${personText}${inferMark}。`);

    vp.notes.forEach((n) => notes.push(n + '。'));

    if (vInfo.kind === 'imp') {
      notes.push('非人称の存在表現（haber）です。後ろの名詞句は文法上「直接目的語（O）」として扱われます。');
    } else if (isGustarLike) {
      notes.push('gustar型構文です。感情・印象を受ける人（I）が前に置かれ、後ろの名詞句・不定詞が文法上の主語（S）になります。');
    } else if (!hasExplicitSubject && vInfo.personIdx >= 0) {
      notes.push(`主語（${SUBJECT_HINTS[vInfo.personIdx]}）は省略されています。動詞の語尾から人称を判断します。`);
    }

    return { parts, notes, verbFound: true };
  }

  // 動詞の後ろを O / C / I / S / M / 従属節 に細かく分割
  function splitPostVerbal(tokens, ctx) {
    const out = [];
    let i = 0;

    // 8a. 動詞直後の副詞 (mucho, poco, bien, mal, ayer, hoy, -mente 等) を M として分離
    // ただし連結動詞 + muy/bastante/tan + 形容詞 は C にまとめる
    if (ctx.kind !== 'link' && tokens.length >= 1) {
      const w0 = tokens[0].toLowerCase();
      const isPostAdv =
        /^(mucho|poco|bien|mal|demasiado|bastante|siempre|nunca|todavía|aún|ya|aquí|allí|allá|ahí|hoy|ayer|mañana|anoche|tarde|temprano|pronto|despacio|rápido|juntos|juntas|solo|sólo|también|tampoco|mejor|peor|así)$/.test(w0) ||
        (w0.length >= 6 && w0.endsWith('mente'));
      if (isPostAdv) {
        // "mucho tiempo", "mucha comida" のように後ろが名詞なら形容詞なので分離しない
        const w1 = (tokens[1] || '').toLowerCase();
        const isQuantifierBeforeNoun =
          tokens.length > 1 &&
          /^(mucho|mucha|muchos|muchas|poco|poca|pocos|pocas|demasiado|bastante)$/.test(w0) &&
          isWord(w1) &&
          !DETERMINERS.has(w1) &&
          !PREPOSITIONS.has(w1) &&
          !SUBORDINATORS.has(w1) &&
          !isInfinitive(w1);
        if (!isQuantifierBeforeNoun) {
          out.push(['M', tokens[0]]);
          i = 1;
        }
      }
    }

    const rem = tokens.slice(i);
    if (!rem.length) return out;

    // 8b. 後ろに続く従属節 (porque, cuando, aunque, mientras, si, para que, antes de que...) を検出して分離
    let subSplit = -1;
    for (let k = 0; k < rem.length; k++) {
      const low = rem[k].toLowerCase();
      const multiLen = matchMultiAt(rem, k, MULTI_SUBORDINATORS);
      if (multiLen > 0) {
        subSplit = k;
        break;
      }
      if (SUBORDINATORS.has(low) && (k > 0 || ctx.kind !== 'link')) {
        // "como" が直前に比較・名詞を伴う単なる前置詞なら除外したいが、後ろに動詞があれば節
        if (low === 'como' && findMainVerbIndex(rem, k + 1) < 0) continue;
        subSplit = k;
        break;
      }
    }

    const core = subSplit >= 0 ? rem.slice(0, subSplit) : rem;
    const subTail = subSplit >= 0 ? rem.slice(subSplit) : [];

    // 8c. core 内部を主要項 (S/O/C) と後続修飾語 (M / I) に分割
    if (core.length) {
      const firstLow = core[0].toLowerCase();

      // gustar型構文: 後ろの非前置詞句は主語 S
      if (ctx.isGustar && !PREPOSITIONS.has(firstLow)) {
        const splitAt = findModifierSplit(core, ctx);
        if (splitAt > 0) {
          out.push(['S', joinEs(core.slice(0, splitAt))]);
          out.push(['M', joinEs(core.slice(splitAt))]);
        } else {
          out.push(['S', joinEs(core)]);
        }
      }
      // 連結動詞 (ser / estar / parecer 等)
      else if (ctx.kind === 'link') {
        // estar + 場所前置詞句 (en casa, en Madrid, aquí, lejos) は M
        if (
          ctx.baseInf === 'estar' &&
          (/^(en|sobre|bajo|entre|cerca|lejos|frente|delante|detrás|dentro|fuera|aquí|ahí|allí|allá)$/.test(firstLow))
        ) {
          out.push(['M', joinEs(core)]);
        } else {
          const splitAt = findModifierSplit(core, ctx);
          if (splitAt > 0) {
            out.push(['C', joinEs(core.slice(0, splitAt))]);
            out.push(['M', joinEs(core.slice(splitAt))]);
          } else {
            out.push(['C', joinEs(core)]);
          }
        }
      }
      // 自動詞・受動態
      else if (ctx.kind === 'intr' || ctx.isPassive) {
        out.push(['M', joinEs(core)]);
      }
      // 先頭が前置詞で始まる場合
      else if (PREPOSITIONS.has(firstLow)) {
        // 人的直接目的語の "a" (例: Veo a mi amigo en el parque, Conozco a María)
        if (firstLow === 'a' && !ctx.isPassive && ctx.kind !== 'intr' && isLikelyPersonalA(core)) {
          const splitAt = findModifierSplit(core, ctx, 1);
          if (splitAt > 0) {
            out.push(['O', joinEs(core.slice(0, splitAt))]);
            out.push(['M', joinEs(core.slice(splitAt))]);
          } else {
            out.push(['O', joinEs(core)]);
          }
        } else {
          out.push(['M', joinEs(core)]);
        }
      }
      // 通常の他動詞 / 授与動詞 / hay
      else {
        // 授与動詞で後ろに "a + 人" がある場合: O + I (+ M)
        let ioIdx = -1;
        if (ctx.kind === 'ditr') {
          for (let k = 1; k < core.length - 1; k++) {
            if (core[k].toLowerCase() === 'a' && isLikelyPersonalA(core.slice(k))) {
              ioIdx = k;
              break;
            }
          }
        }
        if (ioIdx > 0) {
          out.push(['O', joinEs(core.slice(0, ioIdx))]);
          const ioAndRest = core.slice(ioIdx);
          const mSplit = findModifierSplit(ioAndRest, ctx, 1);
          if (mSplit > 0) {
            out.push(['I', joinEs(ioAndRest.slice(0, mSplit))]);
            out.push(['M', joinEs(ioAndRest.slice(mSplit))]);
          } else {
            out.push(['I', joinEs(ioAndRest)]);
          }
        } else {
          const splitAt = findModifierSplit(core, ctx);
          if (splitAt > 0) {
            out.push(['O', joinEs(core.slice(0, splitAt))]);
            out.push(['M', joinEs(core.slice(splitAt))]);
          } else {
            out.push(['O', joinEs(core)]);
          }
        }
      }
    }

    // 8d. 従属節を M として追加
    if (subTail.length) {
      out.push(['M', joinEs(subTail)]);
    }

    return out;
  }

  function isLikelyPersonalA(slice) {
    if (!slice || slice.length < 2) return false;
    const w1 = slice[1];
    const w1Low = w1.toLowerCase();
    const w2Low = (slice[2] || '').toLowerCase();
    // 固有名詞（大文字始まり）
    if (/^[A-ZÁÉÍÓÚÜÑ]/.test(w1)) return true;
    // 人称代名詞・人物名詞
    if (/^(mí|ti|él|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes|nadie|alguien|todos|quien|quién)$/.test(w1Low)) {
      return true;
    }
    const personWords = /^(amigo|amiga|amigos|amigas|padre|madre|padres|hijo|hija|hijos|hijas|hermano|hermana|profesor|profesora|maestro|maestra|médico|doctor|doctora|jefe|jefa|compañero|compañera|vecino|vecina|novio|novia|esposo|esposa|marido|mujer|hombre|niño|niña|persona|personas|gente|familia|abuelo|abuela|tío|tía|primo|prima|cliente|estudiante|estudiantes|alumno|alumna)$/;
    if (personWords.test(w1Low) || (DETERMINERS.has(w1Low) && personWords.test(w2Low))) {
      return true;
    }
    return false;
  }

  // O/C/S の途中で修飾語 (en/con/para/por/desde/hasta/durante/sin/todos los días/ayer/hoy...) が始まる位置を検出
  function findModifierSplit(tokens, ctx, startOffset = 0) {
    for (let k = Math.max(1, startOffset); k < tokens.length; k++) {
      const low = tokens[k].toLowerCase();
      // "de + NP" は前の名詞を修飾することが非常に多い（la puerta de la casa, un vaso de agua）ため分割しない
      if (low === 'de' || low === 'del') continue;
      // "a" は前置詞句の開始（ただし "a + 名詞" が目的語の一部でない場合）
      if (/^(en|con|para|por|desde|hasta|durante|sin|hacia|sobre|entre|contra|según|ante|bajo|tras)$/.test(low)) {
        // "con" の直前が名詞 "café con leche", "pan con mantequilla" 等の定型は残す
        const prevLow = (tokens[k - 1] || '').toLowerCase();
        if (low === 'con' && /^(café|té|pan|arroz|pollo|pasta|agua)$/.test(prevLow)) continue;
        return k;
      }
      if (low === 'a' && k >= 2 && !ctx.isGustar) {
        // 例: "abre la puerta a nuevas ideas" -> a 以下を M に分離
        return k;
      }
      // 文末付近の副詞・時間表現
      if (/^(hoy|ayer|mañana|anoche|ahora|siempre|nunca|todavía|aún|también|tampoco|aquí|allí|allá|temprano|tarde|pronto|juntos|juntas)$/.test(low)) {
        return k;
      }
      if (
        low === 'todos' &&
        tokens[k + 1] &&
        /^(los|las)$/.test(tokens[k + 1].toLowerCase()) &&
        tokens[k + 2] &&
        TIME_UNITS.has(tokens[k + 2].toLowerCase())
      ) {
        return k;
      }
      if (
        /^(cada|esta|este)$/.test(low) &&
        tokens[k + 1] &&
        /^(día|noche|mañana|tarde|semana|mes|año|verano|invierno)$/.test(tokens[k + 1].toLowerCase())
      ) {
        return k;
      }
    }
    return -1;
  }

  // 重文・セミコロン節の分割（例: "Me gusta el café, pero prefiero el té." / "Llueve; por eso me quedo en casa."）
  function splitCoordinatedClauses(tokens) {
    const clauses = [];
    let start = 0;

    for (let i = 1; i < tokens.length - 1; i++) {
      const tok = tokens[i];
      const nextLow = (tokens[i + 1] || '').toLowerCase();

      // セミコロンでの分割
      if (tok === ';') {
        clauses.push(tokens.slice(start, i + 1));
        start = i + 1;
        continue;
      }

      // カンマ + 等位接続詞 (pero, sino, y, o, ni) + 後ろに動詞がある場合
      if (
        tok === ',' &&
        /^(pero|sino|y|e|o|u|ni)$/.test(nextLow) &&
        findMainVerbIndex(tokens, start) >= 0 &&
        findMainVerbIndex(tokens, start) < i &&
        findMainVerbIndex(tokens, i + 2) >= 0
      ) {
        clauses.push(tokens.slice(start, i + 1));
        start = i + 1;
        continue;
      }

      // カンマなしの "pero" / "sino" で前後に動詞がある場合
      if (
        (tok.toLowerCase() === 'pero' || tok.toLowerCase() === 'sino') &&
        tokens[i - 1] !== ',' &&
        findMainVerbIndex(tokens, start) >= 0 &&
        findMainVerbIndex(tokens, start) < i &&
        findMainVerbIndex(tokens, i + 1) >= 0
      ) {
        clauses.push(tokens.slice(start, i));
        start = i;
        continue;
      }
    }

    if (start < tokens.length) {
      clauses.push(tokens.slice(start));
    }
    return clauses;
  }

  function analyzeSpanish(text, knownMap) {
    if (knownMap && knownMap[text]) {
      return { ...knownMap[text], curated: true };
    }

    const tokens = tokenizeEs(text);
    if (!tokens.length) {
      return { parts: [['U', text]], unknown: true, note: '解析対象の語句が見つかりませんでした。' };
    }

    const clauses = splitCoordinatedClauses(tokens);
    const allParts = [];
    const allNotes = [];
    let anyVerb = false;
    let allVerbsFound = true;

    clauses.forEach((clTokens, idx) => {
      const res = parseSingleClause(clTokens);
      if (res.verbFound) anyVerb = true;
      else allVerbsFound = false;
      res.parts.forEach((p) => allParts.push(p));
      if (clauses.length > 1 && res.notes.length) {
        allNotes.push(`【第${idx + 1}節】${res.notes.join(' ')}`);
      } else {
        res.notes.forEach((n) => allNotes.push(n));
      }
    });

    if (!anyVerb) {
      return {
        parts: [['U', text]],
        unknown: true,
        note: '定動詞（活用した動詞）を特定できませんでした。名詞句のみ、または特殊な活用・省略文の可能性があります。',
      };
    }

    return {
      parts: allParts,
      unknown: !allVerbsFound,
      note: allNotes.join(' '),
    };
  }

  global.EsAnalyzer = {
    analyze: analyzeSpanish,
    lookupVerb,
    forms: ES_FORMS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
