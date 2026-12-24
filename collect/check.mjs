// 오프라인 셀프체크: npm run check
import assert from 'node:assert/strict';
import { parseRss, parseTrending, parseYoutube, clean, fmtViews, anissiaItem, parseSeries, findOrigin, tasteScore, kevItems, WATCH } from './sources.mjs';
import { needsKo, parseOpencode } from './translate.mjs';

const rss = parseRss(`<rss><channel><item><title>RTX 6090 &amp; more</title><link>https://x.com/a</link>
<pubDate>Wed, 05 Nov 2026 01:00:00 GMT</pubDate><description><![CDATA[<p>Big <b>news</b></p><img src="https://x.com/i.jpg">]]></description></item>
<item><title></title><link>https://x.com/skip</link></item></channel></rss>`, 'X');
assert.equal(rss.length, 1, '제목 없는 항목은 버린다');
assert.deepEqual([rss[0].title, rss[0].summary, rss[0].image, rss[0].source], ['RTX 6090 & more', 'Big news', 'https://x.com/i.jpg', 'X']);

const tr = parseTrending(`<article class="Box-row"><h2 class="h3"><a href="/foo/bar" class="Link">foo / bar</a></h2>
<p class="col-9 color-fg-muted my-1 pr-4">A <em>tool</em></p><span itemprop="programmingLanguage">Rust</span>
<a href="/foo/bar/stargazers" class="Link"><svg></svg> 12,345</a> <span>1,234 stars today</span></article>`);
assert.deepEqual([tr[0].title, tr[0].summary, tr[0].lang, tr[0].stars, tr[0].gained], ['foo/bar', 'A tool', 'Rust', 12345, 1234]);

const yt = parseYoutube(`<feed xmlns:yt="y" xmlns:media="m"><entry><yt:videoId>abc</yt:videoId><title>Hi</title>
<published>2026-11-04T00:00:00Z</published><media:group><media:community><media:statistics views="54321"/></media:community></media:group></entry></feed>`, 'Ch');
assert.deepEqual([yt[0].url, yt[0].views], ['https://www.youtube.com/watch?v=abc', 54321]);
assert.equal(fmtViews(54321), '5.4만회');
assert.equal(fmtViews(1234567), '123만회');

assert.equal(clean('a'.repeat(300), 10).length, 10);
assert.equal(clean('&lsquo;이미지 2.6&rsquo; &#x27;A&#x27;'), '‘이미지 2.6’ \'A\'');
assert.ok(needsKo('Nvidia launches GPU'));
assert.ok(!needsKo('엔비디아 RTX 출시'));
assert.ok(!needsKo('RTX'));

// 애니시아: 로맨스·종영 제외, 취향 장르 태그, 라프텔 검색 링크
const an = anissiaItem({ week: '4', time: '23:00', subject: '전생검 2기', genres: '이세계,액션,판타지', status: 'ON', thumbnail: 't' });
assert.deepEqual([an.url, an.meta, an.tags, an.excluded], ['https://laftel.net/search?keyword=%EC%A0%84%EC%83%9D%EA%B2%80%202%EA%B8%B0', '목 23:00 · 이세계 · 액션 · 판타지', ['이세계', '액션', '판타지'], false]);
assert.ok(anissiaItem({ week: '1', subject: 'x', genres: '로맨스,코미디', status: 'ON' }).excluded);
assert.ok(anissiaItem({ week: '1', subject: 'x', genres: '액션', status: 'OFF' }).excluded);
assert.equal(tasteScore(['무협/사극', '먼치킨', '개그']), 3); // 무협+사극+먼치킨

// 네이버 시리즈 랭킹 HTML
const se = parseSeries(`<a href="/novel/detail.series?productNo=7"><img src="https://c/x.jpg?type=m79" alt="t"></a><div class="comic_cont"><h3><a href="/novel/detail.series?productNo=7" class="NPI=a:content">화산귀환 [독점]</a></h3>
<p class="info"><em class="score_num">9.8</em><span class="author">비가</span></p><p class="dsc">대 화산파&nbsp;13대 제자</p></div>`, '무협');
assert.deepEqual([se[0].title, se[0].image, se[0].summary, se[0].meta], ['화산귀환 [독점]', 'https://c/x.jpg?type=m260', '대 화산파 13대 제자', '★ 9.8 · 비가']);

// 해외 원문 링크: 프로필·이미지·자기 사이트는 건너뛰고 기사 링크만
const page = `<a href="https://gigglehd.com/gg/1">x</a><img src="https://videocardz.com/a/b.jpg"><a href="https://x.com/Warcraft">p</a>
<a href="https://x.com/jay/status/123">t</a><a href="https://videocardz.com/newz/amd-thing">s</a>`;
assert.equal(findOrigin(page, 'https://gigglehd.com/gg/hard/1'), 'https://x.com/jay/status/123');
assert.equal(findOrigin('<a href="https://www.naver.com/news/1">n</a>', 'https://a.kr/1'), null);

// CISA KEV: 7일 넘은 건 버리고 NVD 링크로
const now = Date.parse('2026-11-19');
const kv = kevItems({ vulnerabilities: [
  { cveID: 'CVE-2026-1', vendorProject: 'F5', product: 'NGINX', vulnerabilityName: 'F5 NGINX Overflow', dateAdded: '2026-11-18', shortDescription: 'x', knownRansomwareCampaignUse: 'Known' },
  { cveID: 'CVE-2025-9', vendorProject: 'Old', product: 'P', vulnerabilityName: 'v', dateAdded: '2026-10-01', shortDescription: 'y' }] }, now);
assert.deepEqual([kv.length, kv[0].url, kv[0].meta], [1, 'https://nvd.nist.gov/vuln/detail/CVE-2026-1', 'CVE-2026-1 · 랜섬웨어 악용']);
assert.ok(WATCH.test(kv[0].title) && !WATCH.test('Oracle 제품 보안 업데이트 권고'));

// 번역 출력: 개수가 다르면 버리고, 빈 칸은 null
const oc = (t) => '{"type":"step_start"}\n' + JSON.stringify({ type: 'text', part: { text: t } });
assert.deepEqual(parseOpencode(oc('```json\n["가"," "]\n```'), 2), ['가', null]);
assert.throws(() => parseOpencode(oc('["가"]'), 2), /개수/);
assert.throws(() => parseOpencode('', 1));

console.log('check ok');
