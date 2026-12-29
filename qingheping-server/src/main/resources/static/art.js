/* ==========================================================================
   青禾评 · 图形库（手写 SVG）
   - 场景插画 sceneArt(type, after)
   - 图表 lineChart / donutChart / radarChart / sparkline
   ========================================================================== */
let __uid = 0;
const uid = p => `${p}${++__uid}`;
const ic = (name, cls) => `<svg class="ic ${cls || ''}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

/* ---------- 场景插画 640×400 ---------- */
const PAL = {
  sky: ['#EAF6F4', '#F7FBFA'], wall: ['#F0EDE6', '#FBF9F5'], floor: '#DCE6E4', line: '#C9D6D3',
  teal: '#0E9E8C', tealL: '#7FD3C7', sky2: '#3B82F6', amber: '#F3A233', coral: '#F0684A', ink: '#243B40', leaf: '#3FAE7E',
};

function sc(inner, c1, c2, ground) {
  const gid = uid('bg');
  const grad = c1 ? `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="640" height="400" fill="url(#${gid})"/>` : '';
  return `<svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="现场照片示意图">${grad}${inner}</svg>`;
}
function badgeOk(x, y) {
  return `<g transform="translate(${x} ${y})"><circle r="26" fill="#0E9E8C"/><circle r="34" fill="#0E9E8C" opacity=".16"/><path d="M-11 1l8 8 15-17" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function bin(x, y, w, h, color, lidOpen) {
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${color}"/><rect x="${x + 6}" y="${y + 16}" width="${w - 12}" height="6" rx="3" fill="#fff" opacity=".28"/>
  ${lidOpen ? `<path d="M${x - 4} ${y - 14} l${w + 8} 0 l-6 12 l${-w + 4} 0 z" fill="${color}" opacity=".9" transform="rotate(-14 ${x + w / 2} ${y})"/>` : `<rect x="${x - 4}" y="${y - 12}" width="${w + 8}" height="12" rx="5" fill="${color}"/><rect x="${x + w / 2 - 10}" y="${y - 20}" width="20" height="9" rx="4" fill="${color}"/>`}</g>`;
}

function trashArt(after) {
  let s = `<rect y="270" width="640" height="130" fill="#D7E2DF"/><rect y="262" width="640" height="12" fill="#C6D3D0"/>
  <rect x="0" y="96" width="640" height="166" fill="#EFECE4"/><rect x="0" y="96" width="640" height="10" fill="#E2DED4"/>
  <rect x="40" y="130" width="120" height="80" rx="6" fill="#E3F1EE"/><rect x="56" y="146" width="88" height="46" rx="4" fill="#CFE8E3"/>
  <rect x="470" y="120" width="140" height="142" rx="8" fill="#E6E1D6"/><rect x="486" y="136" width="108" height="50" rx="6" fill="#F6F3EC"/>
  <text x="540" y="170" text-anchor="middle" font-size="20" fill="#8FA3A0" font-family="sans-serif">市场垃圾点</text>
  <rect x="196" y="180" width="250" height="82" rx="6" fill="#DCE9E5"/>`;
  s += bin(212, 214, 58, 92, '#0E9E8C', !after) + bin(284, 214, 58, 92, '#3B82F6', !after) + bin(356, 214, 58, 92, '#F0684A', !after);
  if (!after) {
    s += `<ellipse cx="248" cy="308" rx="30" ry="12" fill="#4B5F5C"/><ellipse cx="330" cy="312" rx="38" ry="14" fill="#5B706C"/><ellipse cx="410" cy="310" rx="26" ry="10" fill="#4B5F5C"/>
    <path d="M226 292q10-22 26-16t14 26" fill="#2F9A6E"/><circle cx="292" cy="296" r="9" fill="#F3A233"/><circle cx="372" cy="292" r="7" fill="#F0684A"/><circle cx="430" cy="300" r="6" fill="#E8DA6A"/>
    <path d="M180 322q20-8 40 0t40 0 40 0 40 0 40 0" fill="none" stroke="#9FB2AE" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <g transform="translate(96 190)"><rect width="96" height="34" rx="17" fill="#FDECE6"/><circle cx="20" cy="17" r="6" fill="#F0684A"/><text x="34" y="22" font-size="15" font-weight="600" fill="#C24E34" font-family="sans-serif">满溢</text></g>`;
  } else {
    s += `<rect x="196" y="316" width="250" height="10" rx="5" fill="#E9F4F1"/><g transform="translate(500 316)"><rect x="-8" y="-22" width="34" height="26" rx="5" fill="#F3A233"/><circle cx="60" cy="0" r="20" fill="#3FAE7E"/><rect x="52" y="-44" width="16" height="44" rx="8" fill="#2F8F68"/><ellipse cx="56" cy="-52" rx="22" ry="18" fill="#4CC08E"/></g>` + badgeOk(566, 92);
  }
  return sc(s, null, null);
}

function corridorArt(after) {
  let s = `<rect y="0" width="420" height="400" fill="#EFE8DB"/><rect x="420" y="0" width="220" height="400" fill="#E3EEEB"/>
  <rect y="304" width="640" height="96" fill="#D3DDD9"/><path d="M420 304 L640 250 L640 400 L420 400 Z" fill="#C3D2CE"/>
  <path d="M470 306 L600 268 M500 330 L630 292 M530 360 L640 328" stroke="#AFC0BC" stroke-width="3" opacity=".7"/>
  <rect x="36" y="70" width="150" height="236" rx="6" fill="#C9A77F"/><rect x="48" y="84" width="126" height="208" rx="4" fill="#B98F63"/><circle cx="158" cy="192" r="6" fill="#F3D9A4"/>
  <rect x="200" y="62" width="84" height="44" rx="5" fill="#DDEBE7"/><rect x="214" y="76" width="56" height="6" rx="3" fill="#9DBAB4"/><rect x="214" y="88" width="38" height="6" rx="3" fill="#B7CEC9"/>
  <rect x="300" y="104" width="92" height="64" rx="5" fill="#DDEBE7"/><rect x="314" y="120" width="64" height="8" rx="4" fill="#A9C5BF"/><rect x="314" y="136" width="44" height="8" rx="4" fill="#BFD5D0"/>
  <rect x="330" y="24" width="70" height="16" rx="8" fill="#F3F8F6"/>
  <path d="M0 304 H420" stroke="#B9C8C4" stroke-width="4"/>`;
  if (!after) {
    s += `<g><rect x="212" y="222" width="76" height="72" rx="4" fill="#C9975C"/><rect x="212" y="222" width="76" height="10" rx="4" fill="#B5824A"/><rect x="222" y="238" width="56" height="6" rx="3" fill="#A8743E" opacity=".6"/><rect x="276" y="178" width="66" height="60" rx="4" fill="#D8B07A"/><path d="M276 194h66M309 178v60" stroke="#B98F5C" stroke-width="3"/><rect x="292" y="152" width="52" height="46" rx="4" fill="#C9A16B"/></g>
    <path d="M186 294 l72 0 l10 -52 l70 0 l0 52 l68 0" fill="none" stroke="#A06A3A" stroke-width="0"/>
    <g><rect x="206" y="266" width="92" height="38" rx="8" fill="#8E9A6B"/><rect x="214" y="274" width="34" height="30" rx="6" fill="#7C8A5B"/><rect x="256" y="274" width="34" height="30" rx="6" fill="#7C8A5B"/><rect x="300" y="240" width="66" height="64" rx="7" fill="#66755B"/><rect x="300" y="262" width="66" height="16" fill="#55644C" opacity=".5"/></g>
    <g transform="translate(100 214)"><rect width="96" height="34" rx="17" fill="#FDECE6"/><circle cx="20" cy="17" r="6" fill="#F0684A"/><text x="34" y="22" font-size="15" font-weight="600" fill="#C24E34" font-family="sans-serif">通道占用</text></g>`;
  } else {
    s += `<rect x="196" y="296" width="180" height="8" rx="4" fill="#E4F3EF"/>
    <g transform="translate(262 250)"><rect x="-44" y="0" width="88" height="46" rx="6" fill="#0E9E8C" opacity=".14"/><rect x="-30" y="10" width="60" height="26" rx="4" fill="#0E9E8C" opacity=".28"/></g>` + badgeOk(556, 96);
  }
  return sc(s, null, null);
}

function carArt(after) {
  let s = `<rect width="640" height="400" fill="#DCE5E3"/><rect y="0" width="640" height="86" fill="#CBD8D5"/>
  <rect x="0" y="86" width="640" height="12" fill="#B7C8C4"/>
  <path d="M0 86 V400" stroke="#B7C8C4" stroke-width="0"/>
  <g opacity=".8"><rect x="70" y="20" width="150" height="10" rx="5" fill="#F3F8F6"/><rect x="420" y="20" width="150" height="10" rx="5" fill="#F3F8F6"/></g>
  <rect x="0" y="120" width="640" height="280" fill="#D2DDDA"/>
  <g><rect x="96" y="140" width="448" height="240" fill="none" stroke="#F3C14B" stroke-width="8"/><path d="M120 170 L520 350 M520 170 L120 350" stroke="#F3C14B" stroke-width="0"/>
  <g fill="#F3C14B" opacity=".55"><path d="M100 154 h60 v10 h-60z"/><path d="M100 178 h46 v10 h-46z"/><path d="M100 202 h60 v10 h-60z"/><path d="M100 226 h46 v10 h-46z"/><path d="M100 250 h60 v10 h-60z"/><path d="M100 274 h46 v10 h-46z"/><path d="M100 298 h60 v10 h-60z"/><path d="M100 322 h46 v10 h-46z"/></g></g>
  <text x="320" y="380" text-anchor="middle" font-size="26" font-weight="700" fill="#F3C14B" font-family="sans-serif" letter-spacing="8">消防通道 禁止占用</text>`;
  const car = (x, y, c) => `<g transform="translate(${x} ${y})"><rect x="0" y="20" width="190" height="78" rx="20" fill="${c}"/><path d="M34 22 q16 -30 58 -30 h24 q40 0 56 30 z" fill="#F4F8F7"/><path d="M44 20 q14 -22 46 -22 h10 v22 z" fill="#BFD6E3"/><path d="M104 20 v-22 h10 q30 0 44 22 z" fill="#BFD6E3"/><circle cx="46" cy="100" r="18" fill="#2B3A3E"/><circle cx="46" cy="100" r="8" fill="#9FB2AE"/><circle cx="146" cy="100" r="18" fill="#2B3A3E"/><circle cx="146" cy="100" r="8" fill="#9FB2AE"/></g>`;
  if (!after) {
    s += car(160, 170, '#F0684A') + car(350, 256, '#E5845B');
    s += `<g transform="translate(260 118)"><rect width="110" height="34" rx="17" fill="#FDECE6"/><circle cx="20" cy="17" r="6" fill="#F0684A"/><text x="34" y="22" font-size="15" font-weight="600" fill="#C24E34" font-family="sans-serif">违规占用</text></g>`;
  } else {
    s += `<g transform="translate(150 190)"><rect x="0" y="90" width="30" height="70" rx="8" fill="#F3C14B"/><rect x="10" y="84" width="30" height="76" rx="8" fill="#F7D06B"/><rect x="20" y="78" width="30" height="82" rx="8" fill="#F3C14B"/></g>
    <g transform="translate(440 196)"><rect x="0" y="84" width="30" height="70" rx="8" fill="#F3C14B"/><rect x="-10" y="78" width="30" height="76" rx="8" fill="#F7D06B"/><rect x="-20" y="72" width="30" height="82" rx="8" fill="#F3C14B"/></g>` + badgeOk(560, 110);
  }
  return sc(s, null, null);
}

function railArt(after) {
  let s = `<rect width="640" height="400" fill="#EDF4F1"/><rect y="0" width="640" height="330" fill="#E7EFEC"/>
  <rect x="200" y="0" width="240" height="270" fill="#DDE8E4"/><rect x="228" y="36" width="184" height="150" rx="8" fill="#C9DAD5"/><rect x="228" y="36" width="184" height="150" rx="8" fill="none" stroke="#B4C9C3" stroke-width="4"/><path d="M320 36 V186" stroke="#B4C9C3" stroke-width="4"/>
  <rect x="286" y="150" width="68" height="120" rx="6" fill="#9C8B73"/><rect x="286" y="150" width="68" height="120" rx="6" fill="none" stroke="#E8DCC6" stroke-width="4"/>
  <rect y="270" width="640" height="130" fill="#D2DDD9"/>
  <rect x="420" y="70" width="180" height="200" rx="8" fill="#D7E4E0"/><rect x="444" y="96" width="132" height="60" rx="6" fill="#EFF6F4"/><rect x="460" y="176" width="100" height="10" rx="5" fill="#B5CAC4"/><rect x="460" y="198" width="72" height="10" rx="5" fill="#C4D5D1"/>`;
  if (!after) {
    s += `<g fill="#C2CFCB"><rect x="270" y="272" width="100" height="22" rx="4"/><rect x="258" y="294" width="124" height="22" rx="4"/><rect x="246" y="316" width="148" height="24" rx="4"/><rect x="234" y="340" width="172" height="24" rx="4"/></g>
    <g transform="translate(380 300)"><circle cx="0" cy="-10" r="15" fill="#3B82F6"/><path d="M-10 4 h20 v34 h-20z" fill="#3B82F6"/><path d="M-8 38 h16 v28 h-6 v-20 h-4 v20 h-6z" fill="#2F6BD0"/><circle cx="-26" cy="58" r="20" fill="none" stroke="#3B82F6" stroke-width="5"/><path d="M-46 58 h40" stroke="#3B82F6" stroke-width="5"/></g>
    <g transform="translate(150 250)"><rect width="116" height="34" rx="17" fill="#FDECE6"/><circle cx="20" cy="17" r="6" fill="#F0684A"/><text x="34" y="22" font-size="15" font-weight="600" fill="#C24E34" font-family="sans-serif">无障碍缺失</text></g>`;
  } else {
    s += `<path d="M258 272 L420 356 L420 400 L310 400 L184 330 Z" fill="#BFDAD3"/><path d="M258 272 L184 330 L310 400 L420 400 L420 356 Z" fill="#9CCBC0"/>
    <path d="M222 296 L410 372" stroke="#EAF6F3" stroke-width="5" stroke-linecap="round"/><path d="M200 318 L380 390" stroke="#F3C14B" stroke-width="7" stroke-dasharray="26 18"/>
    <g stroke="#6FA99E" stroke-width="6" stroke-linecap="round"><path d="M330 270 V344"/><path d="M300 270 L300 326"/><path d="M360 270 V356"/></g>
    <g transform="translate(380 250)"><circle cx="0" cy="-10" r="15" fill="#0E9E8C"/><path d="M-10 4 h20 v34 h-20z" fill="#0E9E8C"/><path d="M-8 38 h16 v28 h-6 v-20 h-4 v20 h-6z" fill="#0B8475"/><circle cx="-26" cy="58" r="20" fill="none" stroke="#0E9E8C" stroke-width="5"/><path d="M-46 58 h40" stroke="#0E9E8C" stroke-width="5"/></g>` + badgeOk(566, 96);
  }
  return sc(s, null, null);
}

function treeArt(after) {
  const t1 = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-7" y="-10" width="14" height="60" rx="6" fill="#8A6A4A"/><circle cx="0" cy="-44" r="40" fill="${c}"/><circle cx="-30" cy="-24" r="26" fill="${c}" opacity=".9"/><circle cx="30" cy="-26" r="28" fill="${c}" opacity=".92"/></g>`;
  let s = `<rect width="640" height="400" fill="#E9F4EE"/><ellipse cx="320" cy="430" rx="520" ry="150" fill="#BFE0C4"/><ellipse cx="120" cy="410" rx="300" ry="110" fill="#A9D6B4"/><ellipse cx="560" cy="420" rx="300" ry="110" fill="#A9D6B4"/>
  <rect x="430" y="50" width="120" height="82" rx="10" fill="#F7F3EA"/><rect x="450" y="66" width="50" height="80" fill="#DCE8E4"/><rect x="500" y="66" width="50" height="80" fill="#DCE8E4"/>
  ${t1(110, 260, 1.25, '#4FB786')}${t1(190, 240, .9, '#5FC493')}${t1(560, 270, 1.1, '#44AD7D')}`;
  if (!after) {
    s += `<ellipse cx="360" cy="344" rx="104" ry="30" fill="#C8A16E"/><ellipse cx="362" cy="338" rx="82" ry="20" fill="#B58B58"/><path d="M300 334 q24-14 48 0 t48 0" fill="none" stroke="#A47A48" stroke-width="4" stroke-linecap="round"/>
    <g transform="translate(212 250)"><rect width="104" height="34" rx="17" fill="#FEF3E2"/><circle cx="20" cy="17" r="6" fill="#F3A233"/><text x="34" y="22" font-size="15" font-weight="600" fill="#A66B16" font-family="sans-serif">黄土裸露</text></g>`;
  } else {
    s += `<ellipse cx="360" cy="344" rx="108" ry="32" fill="#6FBF8B"/><ellipse cx="360" cy="340" rx="86" ry="22" fill="#57B27A"/>
    <g fill="#E8E2D2"><ellipse cx="318" cy="340" rx="17" ry="7"/><ellipse cx="360" cy="336" rx="17" ry="7"/><ellipse cx="402" cy="342" rx="17" ry="7"/><ellipse cx="340" cy="352" rx="17" ry="7"/><ellipse cx="384" cy="354" rx="17" ry="7"/></g>
    <g stroke="#4FA36E" stroke-width="4" stroke-linecap="round"><path d="M300 330 q-6 -16 -16 -20"/><path d="M420 332 q8 -16 18 -18"/><path d="M330 322 q2 -14 10 -18"/><path d="M394 324 q-2 -14 -10 -18"/></g>` + badgeOk(560, 100);
  }
  return sc(s, null, null);
}

function facilityArt(after) {
  let s = `<rect width="640" height="400" fill="#EAF3F1"/><rect y="300" width="640" height="100" fill="#D2DEDA"/>
  <rect x="96" y="72" width="448" height="240" rx="12" fill="${after ? '#FBFDFC' : '#EFEDE6'}"/>
  <rect x="96" y="72" width="448" height="58" rx="12" fill="${after ? '#0E9E8C' : '#9BA8A5'}"/>
  <text x="320" y="108" text-anchor="middle" font-size="22" font-weight="700" fill="#fff" font-family="'PingFang SC','Microsoft YaHei',sans-serif">社区综合服务站</text>
  <rect x="128" y="154" width="92" height="110" rx="8" fill="#CFE0DC"/><rect x="232" y="154" width="92" height="110" rx="8" fill="#CFE0DC"/><rect x="460" y="160" width="60" height="128" rx="6" fill="${after ? '#0E9E8C' : '#8B9895'}" opacity=".85"/>
  <g><rect x="352" y="170" width="84" height="60" rx="8" fill="${after ? '#E4F6F2' : '#E3E0D8'}"/><path d="M368 200 l12 12 22-24" fill="none" stroke="${after ? '#0E9E8C' : '#9BA8A5'}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="352" y="242" width="84" height="10" rx="5" fill="#D5E2DF"/><rect x="352" y="260" width="56" height="10" rx="5" fill="#D5E2DF"/></g>`;
  if (!after) {
    s += `<g transform="translate(392 300)"><rect x="0" y="-6" width="120" height="16" rx="8" fill="#F3A233" opacity=".8"/><rect x="60" y="-6" width="16" height="44" rx="8" fill="#F3A233" opacity=".8"/></g>
    <g transform="translate(140 250)"><rect width="116" height="34" rx="17" fill="#FEF3E2"/><circle cx="20" cy="17" r="6" fill="#F3A233"/><text x="34" y="22" font-size="15" font-weight="600" fill="#A66B16" font-family="sans-serif">时段不足</text></g>`;
  } else {
    s += `<g transform="translate(120 316)"><rect width="400" height="34" rx="17" fill="#E4F6F2"/><circle cx="24" cy="17" r="6" fill="#0E9E8C"/><text x="40" y="23" font-size="15" font-weight="600" fill="#0B7F73" font-family="'PingFang SC','Microsoft YaHei',sans-serif">服务时段已延长 · 助餐配送已开通</text></g>` + badgeOk(566, 96);
  }
  return sc(s, null, null);
}

function posterArt(after) {
  let s = `<rect width="640" height="400" fill="#F3EEE3"/><rect y="322" width="640" height="78" fill="#D9D2C4"/>
  <rect x="70" y="70" width="500" height="252" rx="10" fill="${after ? '#FBF7EE' : '#E6E0D2'}"/>
  <path d="M70 210 q90 -70 180 -10 t160 -22 q70 -30 160 6 V322 H70 Z" fill="${after ? '#8FD0BE' : '#CFC8B8'}"/>
  <path d="M70 262 q110 -42 220 0 t280 -14 V322 H70 Z" fill="${after ? '#4FAF8F' : '#BDB5A3'}"/>
  <circle cx="486" cy="122" r="34" fill="${after ? '#F6C05B' : '#D8D2C4'}"/>
  ${after ? `<path d="M120 140 q30 -26 60 0 M180 138 q26 -20 52 2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><g fill="#fff" opacity=".85"><circle cx="164" cy="106" r="5"/><circle cx="176" cy="98" r="4"/></g>` : `<path d="M110 132 q30 -22 60 0 M180 132 q26 -18 52 0" fill="none" stroke="#B5AD9B" stroke-width="5" stroke-linecap="round"/>`}
  <rect x="70" y="70" width="500" height="252" rx="10" fill="none" stroke="#DCD4C4" stroke-width="6"/>
  <text x="320" y="370" text-anchor="middle" font-size="21" font-weight="600" fill="${after ? '#0B7F73' : '#7C7566'}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${after ? '川西林盘 · 农耕文化展示墙' : '展示墙内容陈旧 · 待更新'}</text>`;
  if (after) s += badgeOk(560, 96);
  return sc(s, null, null);
}

function genericArt(after) {
  let s = `<rect width="640" height="400" fill="#EDF3F1"/><rect y="306" width="640" height="94" fill="#D4DFDC"/>
  <rect x="110" y="64" width="420" height="248" rx="12" fill="${after ? '#FCFEFD' : '#F0EEE7'}"/>
  <rect x="110" y="64" width="420" height="52" rx="12" fill="${after ? '#3B82F6' : '#9EAAA7'}"/>
  <circle cx="146" cy="90" r="11" fill="#fff" opacity=".85"/><rect x="170" y="82" width="150" height="14" rx="7" fill="#fff" opacity=".85"/>
  <g fill="${after ? '#D9E8F4' : '#E2DFD7'}"><rect x="140" y="140" width="110" height="72" rx="8"/><rect x="266" y="140" width="110" height="72" rx="8"/><rect x="392" y="140" width="110" height="72" rx="8"/><rect x="140" y="228" width="110" height="56" rx="8"/><rect x="266" y="228" width="110" height="56" rx="8"/><rect x="392" y="228" width="110" height="56" rx="8"/></g>
  <g fill="none" stroke="${after ? '#3B82F6' : '#A8B4B1'}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M176 172 l14 14 26-30"/><path d="M302 172 l14 14 26-30"/><path d="M428 172 l14 14 26-30"/></g>
  <g fill="${after ? '#B7CEE8' : '#C9C6BD'}"><rect x="162" y="248" width="66" height="8" rx="4"/><rect x="288" y="248" width="66" height="8" rx="4"/><rect x="414" y="248" width="66" height="8" rx="4"/></g>`;
  if (!after) s += `<g transform="translate(100 220)"><rect width="96" height="34" rx="17" fill="#FEF3E2"/><circle cx="20" cy="17" r="6" fill="#F3A233"/><text x="34" y="22" font-size="15" font-weight="600" fill="#A66B16" font-family="sans-serif">待处理</text></g>`;
  else s += badgeOk(556, 96);
  return sc(s, null, null);
}

const ART = { trash: trashArt, corridor: corridorArt, car: carArt, rail: railArt, tree: treeArt, facility: facilityArt, poster: posterArt, generic: genericArt };
function sceneArt(type, after) {
  return (ART[type] || genericArt)(!!after);
}
const THUMB = {
  trash: ['#F0684A', '#F3A233', 'trash'], corridor: ['#0E9E8C', '#2BB8A6', 'alert'], car: ['#3B82F6', '#5B9BF8', 'car'], rail: ['#0E9E8C', '#3FAE7E', 'tool'],
  tree: ['#3FAE7E', '#7BCB9B', 'tree'], facility: ['#3B82F6', '#6C8CF5', 'building'], poster: ['#8B5CF6', '#B49BF8', 'flag'], generic: ['#3B82F6', '#3BB8B0', 'doc'],
};
function sceneThumb(type) {
  const [c1, c2, icon] = THUMB[type] || THUMB.generic;
  const id = uid('tg');
  return `<svg viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="44" height="44" rx="12" fill="url(#${id})"/><circle cx="36" cy="8" r="16" fill="#fff" opacity=".12"/><use href="#i-${icon}" x="11" y="11" width="22" height="22" style="color:#fff"/></svg>`;
}

/* ---------- 折线图 ---------- */
function smoothPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`;
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}
function lineChart(o) {
  const w = o.w || 520, h = o.h || 228;
  const pad = Object.assign({ l: 34, r: 46, t: 16, b: 28 }, o.pad || {});
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const { yMin, yMax } = o;
  const n = o.labels.length;
  const X = i => pad.l + iw * (i / Math.max(1, n - 1));
  const Y = v => pad.t + ih * (1 - (v - yMin) / (yMax - yMin));
  const dark = !!o.dark;
  const gridC = dark ? 'rgba(140,190,200,.14)' : '#EAF1F0';
  const axisC = dark ? '#7FA3B0' : '#90A3AA';
  const labels = o.labels || [];
  let s = `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">`;
  (o.ticks || []).forEach(t => {
    const y = Y(t).toFixed(1);
    s += `<line x1="${pad.l}" y1="${y}" x2="${w - pad.r}" y2="${y}" stroke="${gridC}" stroke-width="1" stroke-dasharray="${dark ? '3 4' : '4 4'}"/>`;
    s += `<text x="${pad.l - 8}" y="${(+y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="${axisC}" font-family="Bahnschrift, sans-serif">${o.yFmt ? o.yFmt(t) : t}</text>`;
  });
  labels.forEach((lb, i) => {
    if (o.xEvery && i % o.xEvery !== 0 && i !== n - 1) return;
    s += `<text x="${X(i).toFixed(1)}" y="${pad.t + ih + 18}" text-anchor="middle" font-size="11" fill="${axisC}">${lb}</text>`;
  });
  const endLabels = [];
  /* 末端标签纵向避让：按期望位置升序排布，最小间距 15px，避免相邻折线数值重叠 */
  const endWant = o.series.map(se => Y(se.data[n - 1]) + 4);
  {
    const order = endWant.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
    let prev = -1e9;
    order.forEach(o2 => {
      let y = Math.max(o2.y, prev + 15);
      endWant[o2.i] = y; prev = y;
    });
  }
  o.series.forEach((se, si) => {
    const pts = se.data.map((v, i) => ({ x: X(i), y: Y(v) }));
    const d = smoothPath(pts);
    if (se.area) {
      const gid = uid('area');
      s += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${se.color}" stop-opacity="${dark ? .30 : .18}"/><stop offset="1" stop-color="${se.color}" stop-opacity="0"/></linearGradient></defs>`;
      s += `<path d="${d} L${pts[n - 1].x.toFixed(1)},${(pad.t + ih).toFixed(1)} L${pts[0].x.toFixed(1)},${(pad.t + ih).toFixed(1)} Z" fill="url(#${gid})"/>`;
    }
    s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="${se.width || (dark ? 2.8 : 2.4)}" stroke-linecap="round" stroke-linejoin="round" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''} opacity="${se.opacity || 1}"/>`;
    if (se.dots) pts.forEach(p => { s += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="${dark ? '#08222B' : '#fff'}" stroke="${se.color}" stroke-width="2"/>`; });
    if (o.endLabels !== false) {
      const last = pts[n - 1];
      const tx = last.x + 8;
      const ty = endWant[si];
      s += `<circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4" fill="${dark ? '#08222B' : '#fff'}" stroke="${se.color}" stroke-width="2.4"/>`;
      if (se.label !== false) s += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="12.5" font-weight="600" fill="${se.labelColor || se.color}" font-family="Bahnschrift, sans-serif">${se.data[n - 1]}${o.suffix || ''}</text>`;
    }
  });
  s += `</svg>`;
  return s;
}

/* ---------- 环形图 ---------- */
function donutChart(items, o) {
  o = o || {};
  const size = o.size || 150, thick = o.thick || 20;
  const r = (size - thick) / 2, c = size / 2, C = 2 * Math.PI * r;
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  const gap = o.gap === undefined ? 3 : o.gap;
  let off = 0;
  let s = `<svg class="donut-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${o.track || (o.dark ? 'rgba(140,190,200,.12)' : '#EEF4F3')}" stroke-width="${thick}"/>`;
  items.forEach(it => {
    const len = C * it.value / total;
    const draw = Math.max(len - gap, 0.5);
    s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${it.color}" stroke-width="${thick}" stroke-dasharray="${draw.toFixed(2)} ${(C - draw).toFixed(2)}" stroke-dashoffset="${(-off - gap / 2).toFixed(2)}" transform="rotate(-90 ${c} ${c})" ${o.dimOpacity && !it.hi ? `opacity="${o.dimOpacity}"` : ''}/>`;
    off += len;
  });
  if (o.centerVal) {
    s += `<text x="${c}" y="${c + 2}" text-anchor="middle" font-family="Bahnschrift, sans-serif" font-size="${o.centerSize || 24}" font-weight="600" fill="${o.valColor || '#0B7F73'}">${o.centerVal}</text>`;
    s += `<text x="${c}" y="${c + 20}" text-anchor="middle" font-size="11" fill="${o.subColor || '#90A3AA'}">${o.centerSub || ''}</text>`;
  }
  s += `</svg>`;
  return s;
}

/* ---------- 雷达图 ---------- */
function radarChart(o) {
  const w = 360, h = 286, cx = 180, cy = 146, R = 92;
  const min = o.min === undefined ? 60 : o.min, max = o.max || 100;
  const n = o.axes.length;
  const dark = !!o.dark;
  const grid = dark ? 'rgba(140,190,200,.16)' : '#E6EFED';
  const axisTxt = dark ? '#9DBCC6' : '#5B7078';
  const ang = i => (-90 + i * 360 / n) * Math.PI / 180;
  const P = (i, v) => {
    const rr = R * (Math.max(min, Math.min(max, v)) - min) / (max - min);
    return { x: cx + rr * Math.cos(ang(i)), y: cy + rr * Math.sin(ang(i)) };
  };
  let s = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:330px;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">`;
  for (let k = 1; k <= 4; k++) {
    const pts = o.axes.map((_, i) => { const p = P(i, min + (max - min) * k / 4); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ');
    s += `<polygon points="${pts}" fill="${k === 4 ? (dark ? 'rgba(140,190,200,.04)' : '#F7FBFA') : 'none'}" stroke="${grid}" stroke-width="1"/>`;
  }
  o.axes.forEach((_, i) => { const p = P(i, max); s += `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="${grid}" stroke-width="1"/>`; });
  o.series.forEach(se => {
    const pts = se.values.map((v, i) => { const p = P(i, v); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; });
    s += `<polygon points="${pts.join(' ')}" fill="${se.color}" fill-opacity="${se.fill === false ? 0 : (se.fillOpacity || .14)}" stroke="${se.color}" stroke-width="2" stroke-linejoin="round" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''}/>`;
    if (!se.dash) se.values.forEach((v, i) => { const p = P(i, v); s += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="${dark ? '#08222B' : '#fff'}" stroke="${se.color}" stroke-width="2"/>`; });
  });
  o.axes.forEach((ax, i) => {
    const a = ang(i), lr = R + 26;
    const x = cx + lr * Math.cos(a), y = cy + lr * Math.sin(a);
    const anchor = Math.abs(Math.cos(a)) < 0.25 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end');
    const dy = Math.sin(a) > 0.5 ? 8 : Math.sin(a) < -0.5 ? -6 : 2;
    s += `<text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}" font-size="12" fill="${axisTxt}">${ax}</text>`;
    if (o.scores) s += `<text x="${x.toFixed(1)}" y="${(y + dy + 15).toFixed(1)}" text-anchor="${anchor}" font-family="Bahnschrift, sans-serif" font-size="13" font-weight="600" fill="${o.scoreColor || (dark ? '#BFE9E1' : '#0B7F73')}">${o.scores[i]}</text>`;
  });
  s += `</svg>`;
  return s;
}

/* ---------- 迷你趋势线 ---------- */
function sparkline(svg, values, color) {
  const w = 84, h = 34, p = 3;
  const min = Math.min(...values), max = Math.max(...values), span = (max - min) || 1;
  const pts = values.map((v, i) => ({ x: p + (w - 2 * p) * i / (values.length - 1), y: h - p - (h - 2 * p) * (v - min) / span }));
  const d = smoothPath(pts);
  const areaD = `${d} L${w - p},${h} L${p},${h} Z`;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = `<path d="${areaD}" fill="${color}" opacity=".10"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/><circle cx="${pts[pts.length - 1].x.toFixed(1)}" cy="${pts[pts.length - 1].y.toFixed(1)}" r="2.8" fill="${color}"/>`;
}
