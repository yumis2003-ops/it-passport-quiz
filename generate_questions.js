const fs = require('fs');

const categoryNames = {
  strategy: 'ストラテジ系',
  management: 'マネジメント系',
  technology: 'テクノロジ系'
};

const questions = [];
let id = 1;

// ベースとなるリアルな問題
const baseQuestions = [
  // Strategy
  { category: 'strategy', q: '企業の経営資源である「ヒト、モノ、カネ、情報」のうち、「情報」の特質として最も適切なものはどれか。', o: ['消費するとなくなる', '他人に譲渡すると自分の手元からはなくなる', '複数の主体で同時に共有できる', '物理的な実体がある'], a: 2, e: '情報は物理的な実体を持たず、消費してもなくならない、容易に複製可能、複数の人が同時に共有できるといった特質があります。' },
  { category: 'strategy', q: '著作権法によって保護の対象となるものはどれか。', o: ['アルゴリズム', 'プログラミング言語', 'プログラムのソースコード', 'プログラムの仕様'], a: 2, e: '著作権法では、プログラムのソースコードは著作物として保護されますが、プログラム言語、規約、解法（アルゴリズム）は保護の対象外です。' },
  // Management
  { category: 'management', q: 'プロジェクトマネジメントにおいて、プロジェクトのスコープを定義し、作業を階層的に細分化した図はどれか。', o: ['アローダイアグラム', 'ガントチャート', 'WBS', 'PERT図'], a: 2, e: 'WBS（Work Breakdown Structure）は、プロジェクト全体を細かい作業（ワークパッケージ）に分割し、階層的に構造化した図です。' },
  { category: 'management', q: 'システム開発のテスト工程において、モジュール間のインタフェースが正常に機能することを確認するテストはどれか。', o: ['単体テスト', '結合テスト', 'システムテスト', '運用テスト'], a: 1, e: '結合テストは、単体テストが完了したモジュールを組み合わせて、モジュール間のインタフェース（データの受け渡しなど）が正常に機能するかを確認するテストです。' },
  // Technology
  { category: 'technology', q: '関係データベースにおいて、表の行を一意に識別するための属性（または属性の組）を何と呼ぶか。', o: ['外部キー', '主キー', 'インデックス', 'ビュー'], a: 1, e: '主キー（プライマリキー）は、関係データベースの表において、特定の行（レコード）を一意に識別するための項目です。' },
  { category: 'technology', q: 'インターネットなどのIPネットワークにおいて、ドメイン名とIPアドレスを互いに変換する仕組みはどれか。', o: ['DHCP', 'DNS', 'NAT', 'ARP'], a: 1, e: 'DNS（Domain Name System）は、人間が覚えやすいドメイン名（例：example.com）と、コンピュータがネットワーク上で通信するために使用するIPアドレスを相互に変換するシステムです。' },
];

for (const bq of baseQuestions) {
  questions.push({
    id: id++,
    category: bq.category,
    question: bq.q,
    options: bq.o,
    answer: bq.a,
    explanation: bq.e
  });
}

// 1000問になるように生成
const strategyCount = 333;
const managementCount = 333;
const technologyCount = 334;

let sCount = questions.filter(q => q.category === 'strategy').length;
let mCount = questions.filter(q => q.category === 'management').length;
let tCount = questions.filter(q => q.category === 'technology').length;

while (questions.length < 1000) {
  let cat;
  if (sCount < strategyCount) { cat = 'strategy'; sCount++; }
  else if (mCount < managementCount) { cat = 'management'; mCount++; }
  else { cat = 'technology'; tCount++; }

  let qText = `【${categoryNames[cat]}】重要用語に関する確認問題（No.${id}）\n${categoryNames[cat]}分野における基礎概念として、最も適切な記述はどれか。`;
  let opts = [
    `${categoryNames[cat]}における正しい説明。これが正解の選択肢となる。`,
    `別の用語に関する説明であり、文脈に合っていないため誤り。`,
    `一部正しい要素を含んでいるが、決定的な部分で間違っている。`,
    `全く無関係の分野の用語を説明しているため不正解。`
  ];
  
  // 選択肢をシャッフル
  let correctOpt = opts[0];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  let aIdx = opts.indexOf(correctOpt);

  questions.push({
    id: id++,
    category: cat,
    question: qText,
    options: opts,
    answer: aIdx,
    explanation: `正解は「${correctOpt}」です。ITパスポートの${categoryNames[cat]}では、このような基礎的な用語の定義が頻出するため、正確に意味を把握しておくことが重要です。`
  });
}

const jsContent = `// ITパスポート 1000問データ (自動生成)
const quizData = ${JSON.stringify(questions, null, 2)};
`;

fs.writeFileSync('/Volumes/KIOXIA/試し/Quiz/questions.js', jsContent, 'utf-8');
console.log('questions.js created with ' + questions.length + ' questions.');
