import type { CaseGroup } from './sheet';

// 事例ページの導入文と説明文(検索結果に出る文)で引用する文面の選び方
// ふだんは最新の事例の1行目(メールなら件名)。QUOTE_PICKS に書いたページだけ、指定した事例の1行目にする

// slug → そのページの事例の1行目に含まれる文字列(空白は無視して探す)
// 含む事例のうち一番新しいものの1行目を引用する。ここに書いた文字列そのものは使わないので、引用は必ず実際に届いた文面になる
// 選び方:Search Console で、そのページが表示されている検索語に近い件名を選ぶ
// 見つからない(その事例が非公開になった など)ときは、ビルドのログに [quote] の警告を出し、最新の事例の1行目に戻す
export const QUOTE_PICKS: Record<string, string> = {
  // 2026-11 見直し:直近3か月の検索語は本文の貼り付けが中心で、「プライム会費」の件名では検索されていない
  // 一番上位に出ている「アマゾンプライム更新に際してのお支払い方法を確認」(5.8位)に近い件名にする
  'amazon-payment': 'プライム会員の更新手続きのために支払い方法を確認してください',
  // 2026-12 見直し:直近28日は「iCloud+ 更新に伴うお支払い確認」「iCloud+ の更新に必要な決済を完了できませんでした」など、iCloud+ の文面での検索が中心
  'apple-payment': 'iCloud+ サブスクリプション処理が失敗しました',
  // 「ネットフリックス メンバーシップ料金 メール」「メンバーシップ料金を決済できませんでした」での検索が一番多い
  // 2026-11 時点では最新の事例の1行目と同じだが、新しい事例が届いても引用が変わらないよう固定する
  'netflix-payment': 'メンバーシップの有効期限が近づいています',
  // 「イオンからのおたより」(差出人名)での検索が多く、3位前後に出ている。最新の件名にはこの言葉がない
  // 1行目がこの差出人名の事例(2026-11-07 受信)を選ぶと、件名とつなげて「イオンからのおたより 【重要】ご利用限度額…」を引用する
  'aeon-card-upgrade': 'イオンからのおたより',
  // 「amazon 不在メール」で検索されている。最新の件名(日時変更のご案内)には「不在」がない
  'amazon-delivery': '本日お届けに伺いましたがご不在でした',
  // 「ご利用者 様 お客様のアカウントにおいて、異なるipアドレスからの頻繁なネットワークログインが検出されました」で検索されている。最新の事例の1行目は絵文字入り
  'whatsapp-account-lock': '異なるIPアドレスからの頻繁なネットワークログイン',
  // 最新の事例(2026-12-03)は件名が < > の行で引用から外れ、あいさつ文が引用されてしまう。「楽天カード 引き下げ」「減枠」で検索されている
  'rakuten-card-upgrade': 'ご利用可能枠の引き下げと「現在額保留申請」のご案内',
};

// slug → そのページの事例の本文のどこかの行に含まれる文字列(空白は無視して探す)
// 1行目があいさつ文(「いつも〇〇をご利用いただき…」など)で、どのメールにも当てはまってしまうページだけに書く。QUOTE_PICKS より優先する
// 含む行のうち一番新しい事例のものを、行ごと引用する(< > だけの行は括弧を外す)。書いた文字列そのものは使わないので、引用は必ず実際に届いた文面になる
export const QUOTE_LINES: Record<string, string> = {
  // 1行目は「お客様各位 いつもご利用ありがとうございます」
  'aeon-card-account-lock': '長期間ログインが確認できない状態',
  'rakuten-points': 'SPUの適用条件について',
  // 1行目は「平素よりMercariをご利用いただき…」(その前は < > の行)
  'mercari-account-lock': '普段と異なる環境からのアクセスおよび不正な決済の試行',
  // 1行目は「重要なお知らせ お客様各位」
  'nenkin-verify': 'ねんきん定期届の再確認について',
  // 1行目は「いつも三井住友カードをご利用いただき…」(その前の < > の行が件名にあたる)
  'smbc-card-verify': 'ご登録情報の確認手続きに関するご案内',
  // 1行目は罫線(━━━)
  'yodobashi-points': 'ヨドバシゴールドポイントご利用期限のお知らせ',
  'mi-card-upgrade': 'ショッピングご利用枠の見直し（減額）に関する重要なお知らせ',
};

// 引用に使う行:伏せ字([メールアドレス]、CL=*** など)と、< > だけの行(<楽天サポート> などの見出し)、差出人の行(apple<[メールアドレス]>)は除き、1行目が短いときは2行目もつなげる
export function headLine(body: string): string {
  const lines = body
    .replace(/\[[^\]\n]*\]|[A-Za-z]+\s*[=:]\s*\*{3}/g, '')
    .split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l && !/^<[^<>]*>$/.test(l) && !/<\s*>$/.test(l));
  // 私用領域の文字(Apple のロゴ U+F8FF など)は多くの端末で空白や□になるので外す
  return ([...(lines[0] ?? '')].length < 12 ? lines.slice(0, 2).join(' ') : lines[0])
    .replace(/[-]/g, '').replace(/\s+/g, ' ').trim();
}

const squash = (s: string) => s.replace(/\s+/g, '');

// そのページで引用する行(cases は新しい順に並んでいる)
export function quoteHead(group: CaseGroup): string {
  const latest = headLine(group.cases[0].body);
  const line = QUOTE_LINES[group.slug];
  if (line) {
    const found = group.cases
      .flatMap((c) => c.body.split(/\r?\n/))
      .map((l) => l.replace(/\s+/g, ' ').trim().replace(/^<([^<>]*)>$/, '$1').trim())
      .find((l) => squash(l).includes(squash(line)));
    if (found) return found;
    console.warn(`[quote] ${group.slug}: 「${line}」を含む行が見つからないため、最新の事例の1行目を引用します(src/lib/quotes.ts の QUOTE_LINES)`);
  }
  const pick = QUOTE_PICKS[group.slug];
  if (!pick) return latest;
  const hit = group.cases.map((c) => headLine(c.body)).find((h) => squash(h).includes(squash(pick)));
  if (!hit) console.warn(`[quote] ${group.slug}: 「${pick}」を1行目に含む事例が見つからないため、最新の事例の1行目を引用します(src/lib/quotes.ts)`);
  return hit ?? latest;
}
