/* =========================================================
   새해 복 많이 받으란양 — 붉은 양의 해 부적 웹포스터
   하는 일
   1. 마우스를 움직이면: ① 마우스 위치를 CSS 변수(--x, --y)로 넘겨줌 (양, 제목, 눈동자, 낙관이 따라 움직임)
                         ② 털 덩어리를 용수철처럼 출렁이게 만듦
   2. 마우스가 화면 밖으로 나가면: 전부 원래 자리로
   3. 클릭하면: 색 바꾸기 + 도장 찍기 + 털 팡!
   ========================================================= */

const poster = document.querySelector(".poster");
const sheep = document.querySelector(".sheep");

/* ---------- 0. "양" 글자를 동그라미 한가운데에 ----------
   한글 폰트는 글자 위·아래·왼쪽 여백이 폰트마다 달라서, CSS의 가운데 정렬만으로는 살짝 어긋남.
   그래서 "양" 글자가 실제로 칠해진 영역의 크기와 위치를 재서, 어긋난 만큼 옮겨줌. */
function centerYang() {
  const circle = document.querySelector(".title em");
  const glyph = circle.querySelector("span");
  const style = getComputedStyle(circle);
  const size = parseFloat(style.fontSize); // 글자 크기(px)

  // 이미 옮겨둔 게 있으면 0으로 되돌린 다음에 잼
  circle.style.setProperty("--gx", 0);
  circle.style.setProperty("--gy", 0);

  // 화면에서 글자의 기준선(baseline) 위치 찾기:
  // 크기 0짜리 투명한 점을 글자 줄에 넣으면 그 점의 바닥이 기준선에 놓임
  const dot = document.createElement("i");
  dot.style.cssText = "display:inline-block; width:0; height:0";
  glyph.appendChild(dot);
  const circleBox = circle.getBoundingClientRect();
  const baseline = dot.getBoundingClientRect().bottom - circleBox.top; // 동그라미 위에서 기준선까지(px)
  dot.remove();

  // canvas로 "양" 글자가 기준선 위로 얼마나, 아래로 얼마나 칠해지는지 잼
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = style.fontWeight + " " + size + "px " + style.fontFamily;
  const m = ctx.measureText("양");

  // 세로: 글자가 칠해진 영역의 가운데 vs 동그라미의 가운데
  const glyphCenterY =
    baseline - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  const moveY = circleBox.height / 2 - glyphCenterY; // 이만큼 아래로 옮기면 가운데

  // 가로: 글자가 칠해진 영역의 가운데 vs 글자 칸의 가운데
  const glyphCenterX = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
  const moveX = m.width / 2 - glyphCenterX;

  // px 대신 em으로 넘기면 화면 크기가 바뀌어도 그대로 맞음
  circle.style.setProperty("--gx", moveX / size + "em");
  circle.style.setProperty("--gy", moveY / size + "em");
}
document.fonts.ready.then(centerYang); // 폰트가 다 불러와진 뒤에 실행

/* ---------- 털 준비 ----------
   털 12개 + 소용돌이 6개를 "움직이는 물체"로 만들어서 배열에 담아둠.
   x, y   = 제자리에서 얼마나 벗어났는지
   vx, vy = 지금 움직이는 속도 */
const wools = [];
document.querySelectorAll(".puff, .swirl-use").forEach((el) => {
  wools.push({
    el: el,
    homeX: Number(el.dataset.x), // 제자리 (SVG 그림 안의 좌표)
    homeY: Number(el.dataset.y),
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  });
});

/* 느낌을 정하는 숫자들 (바꿔가며 테스트해보기) */
const RANGE = 90; // 마우스가 털에 영향을 주는 거리
const PUSH = 2; // 밀어내는 힘
const DRAG = 0.25; // 마우스가 쓸고 지나갈 때 털이 딸려가는 정도
const SPRING = 0.08; // 제자리로 돌아가려는 힘 (클수록 팽팽)
const FRICTION = 0.86; // 속도가 줄어드는 정도 (1에 가까울수록 오래 출렁임)

let mouseX = -999; // 마우스 위치 (SVG 좌표). -999 = 멀리 있음 = 안 닿음
let mouseY = -999;
let moveX = 0; // 마우스가 방금 움직인 거리
let moveY = 0;

/* ---------- 1. 마우스 움직임 ---------- */
poster.addEventListener("pointermove", (e) => {
  // ① 마우스가 화면의 어디쯤인지 -0.5(왼쪽/위) ~ 0.5(오른쪽/아래) 숫자로 바꿈
  poster.style.setProperty("--x", e.clientX / window.innerWidth - 0.5);
  poster.style.setProperty("--y", e.clientY / window.innerHeight - 0.5);

  // ② 마우스가 SVG 그림 안에서 어느 위치인지 구하기
  //    (SVG 그림은 200 x 170 칸짜리인데 화면에서는 크기가 계속 바뀌니까 비율(scale)로 변환)
  const box = sheep.getBoundingClientRect();
  const scale = Math.min(box.width / 200, box.height / 170);
  const newX = (e.clientX - box.left - (box.width - 200 * scale) / 2) / scale;
  const newY = (e.clientY - box.top - (box.height - 170 * scale) / 2) / scale;

  if (mouseX > -900) {
    moveX = newX - mouseX; // 이번에 얼마나 움직였나 = 마우스 속도
    moveY = newY - mouseY;
  }
  mouseX = newX;
  mouseY = newY;
});

/* ---------- 2. 마우스가 화면 밖으로 나가면 ---------- */
poster.addEventListener("pointerleave", () => {
  poster.style.setProperty("--x", 0);
  poster.style.setProperty("--y", 0);
  mouseX = -999; // 멀리 보내서 더 이상 안 밀리게 → 용수철이 알아서 제자리로 당김
  mouseY = -999;
  moveX = 0;
  moveY = 0;
});

/* ---------- 털 움직이기: 1초에 60번 실행 ----------
   매 순간 털마다 세 가지 힘이 속도를 바꿈
   ① 마우스가 가까우면 바깥으로 밀어냄
   ② 마우스가 쓸고 가면 같이 딸려감
   ③ 제자리에서 멀어질수록 용수철이 당김
   그리고 마찰로 속도를 조금씩 줄임 → 밀렸다가 통통 튀면서 돌아옴 */
function animate() {
  wools.forEach((w) => {
    const dx = w.homeX - mouseX; // 마우스 → 털 방향
    const dy = w.homeY - mouseY;
    const distance = Math.hypot(dx, dy) || 1; // 거리 (0이면 나눗셈 오류가 나서 1로)

    if (distance < RANGE) {
      const power = 1 - distance / RANGE; // 가까울수록 1에 가까움
      w.vx += (dx / distance) * power * PUSH + moveX * power * DRAG;
      w.vy += (dy / distance) * power * PUSH + moveY * power * DRAG;
    }

    w.vx += -w.x * SPRING; // 용수철
    w.vy += -w.y * SPRING;
    w.vx *= FRICTION; // 마찰
    w.vy *= FRICTION;
    w.x += w.vx; // 속도만큼 위치 이동
    w.y += w.vy;

    w.el.style.translate = w.x + "px " + w.y + "px";
  });

  moveX *= 0.8; // 마우스가 멈추면 딸려가는 힘도 금방 사라짐
  moveY *= 0.8;
  requestAnimationFrame(animate); // 다음 프레임에 또 실행
}
animate();

/* ---------- 3. 클릭 ---------- */
const stampTexts = [
  "福",
  "대박",
  "A+",
  "과제 끝",
  "丁未",
  "복 충전",
  "합격",
  "메에~",
];
let count = 0; // 지금까지 클릭한 횟수

poster.addEventListener("click", (e) => {
  count++;

  // (1) 색 바꾸기: body의 data-theme을 0 → 1 → 2 → 3 → 0 ... 으로 돌림
  document.body.dataset.theme = count % 4;

  // (2) 도장 찍기: 새 div를 만들어서 클릭한 자리에 붙임
  const stamp = document.createElement("div");
  stamp.className = "stamp";
  stamp.textContent = stampTexts[count % stampTexts.length];
  stamp.style.left = e.clientX + "px";
  stamp.style.top = e.clientY + "px";
  stamp.style.rotate = Math.random() * 30 - 15 + "deg"; // 삐뚤삐뚤
  poster.appendChild(stamp);

  // 도장이 12개를 넘으면 가장 오래된 것부터 지움
  const stamps = document.querySelectorAll(".stamp");
  if (stamps.length > 12) {
    stamps[0].remove();
  }

  // (3) 털 팡 움직임!: 모든 털에 "바깥쪽으로 가는 속도"를 한 번 줌 → 용수철이 알아서 출렁이며 돌아옴
  wools.forEach((w) => {
    w.vx += ((w.homeX - 100) / 60) * 9; // (100, 80) = 양의 한가운데
    w.vy += ((w.homeY - 80) / 48) * 9;
  });
});
