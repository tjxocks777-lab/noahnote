/* 말을 걸어 주는 캐릭터 한 벌 (v20270102-A). 그림을 바꿀 때는 이 파일만 고친다.
   art 가 null 이면 지금 앱의 노아(noah-face.webp, 눈·팔이 움직임)를 쓴다.
   새 그림은 바탕이 투명한 정사각 그림을 자세마다 한 장씩 두고 이렇게 적는다. 없는 자세는 hi 로 대신한다.
   art:{hi:'who-hi.webp',write:'who-write.webp',think:'who-think.webp',star:'who-star.webp'}
   sink 는 그림 아래쪽이 말풍선 뒤로 들어가는 만큼(그림 높이에 대한 비율), zoom 은 크기. */
window.NoahWho={name:'노아',art:null,zoom:1.14,sink:{base:.06,hi:.12,write:.05,think:.1,star:.03}};
