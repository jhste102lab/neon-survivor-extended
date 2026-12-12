'use strict';
window.BRANCHES = ['집필', '독자', '연재'];
window.ITEMS = [
  ['bolt', 0, '만년필', '신의 필력', '가까운 적을 향해 연사', '여러 적을 꿰뚫는 연사'],
  ['orbit', 0, '회전 책갈피', '무한 서재', '주위를 돌며 적을 밀어냄', '두 겹으로 도는 책갈피'],
  ['nova', 1, '추천 버튼', '베스트 1위', '연속 처치할수록 넓은 파동', '파동 한 번 더'],
  ['arrowrain', 1, '댓글 폭격', '댓글 999+', '하늘에서 댓글이 쏟아짐', '답글까지 연쇄 폭발'],
  ['ricochet', 1, '후원 코인', '큰손의 등장', '튕길수록 강해지는 코인', '반사된 코인이 분열'],
  ['shotgun', 0, '원고 뭉치', '연참 폭풍', '부채꼴로 원고 투척', '모든 방향으로 원고 투척'],
  ['lightning', 0, '빨간펜', '전면 퇴고', '교정 표시 후 한꺼번에 폭발', '교정 표시가 이어짐'],
  ['timerift', 2, '자동 저장', '백업 복구', '적을 느리게 하는 저장 지점', '피격 시 되감기와 충격파'],
  ['drone', 1, '정주행', '밤샘 독서', '계속 이동하면 연사 가속', '함께 쏘는 책 추가'],
  ['shockmine', 2, '스포일러', '결말 유출', '잠시 뒤 터지는 봉투', '폭발한 자리에 둔화 지대'],
  ['frost', 2, '블랙리스트', '영구 차단', '근처 일반 적의 기술 차단', '차단 범위 확대'],
  ['toxic', 2, '표지 일러스트', '명예의 전당', '표지 안에 지속 피해', '영역 안의 적이 받는 피해 증가']
].map(([id,branch,name,evo,hint,plus],icon)=>({id,branch,name,evo,hint,plus,icon}));
window.levels = {};
window.points = 0;
window.newLoadout = () => {
  for (const item of ITEMS) levels[item.id] = item.id === 'bolt' ? 1 : 0;
  window.points = 0;
};
newLoadout();
window.canBuy = id => {
  if (points < 1 || !(levels[id] < 3)) return false;
  if (levels[id] < 2) return true;
  const current = ITEMS.find(item => item.id === id);
  return ITEMS.some(item => item.branch === current.branch && item.id !== id && levels[item.id] > 0);
};
window.buy = id => {
  if (!canBuy(id)) return false;
  --window.points;
  fx(++levels[id] === 3 ? 'evolve' : 'select');
  return true;
};
window.iconHTML = n => `<span aria-hidden="true" class="itemIcon" style="background-position:${n % 6 * 20}% ${Math.floor(n / 6) * 100 / 3}%"></span>`;
window.W = innerWidth;
window.H = innerHeight;
