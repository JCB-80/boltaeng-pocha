(() => {
  'use strict';
  const ing = n => 'assets/ingredients/ing_' + n + '.png';
  const food = n => 'assets/dishes/dish_' + n + '.png';
  const items = {
    onion: [ing(0), '대파', 'Scallion', 'ねぎ'],
    rice: [ing(1), '떡', 'Tteok', '韓国餅'],
    fish: [ing(2), '어묵', 'Fish cake', '練り物'],
    egg: [ing(3), '달걀', 'Egg', '卵'],
    cheese: [ing(4), '치즈', 'Cheese', 'チーズ'],
    dumpling: [ing(5), '만두', 'Mandu', '餃子'],
    noodle: [ing(6), '라면', 'Noodles', '麺'],
    sauce: [ing(7), '고추장', 'Red paste', '辛みそ'],
    cabbage: [ing(8), '배추', 'Napa', '白菜'],
    sausage: [ing(9), '소시지', 'Sausage', 'ソーセージ'],
    shrimp: [ing(10), '새우', 'Shrimp', 'えび'],
    mushroom: [ing(11), '버섯', 'Mushroom', 'きのこ'],
    seaweed: [ing(12), '김말이', 'Gimmari', '海苔巻き'],
    sundae: [ing(14), '순대', 'Soondae', 'スンデ'],
    soup: [ing(15), '육수', 'Stock', 'だし'],
    water: ['💧', '물', 'Water', '水'],
    garlic: ['🧄', '마늘', 'Garlic', 'にんにく'],
    corn: ['🌽', '옥수수', 'Corn', 'コーン'],
    potato: ['🥔', '감자', 'Potato', 'じゃが芋'],
    butter: ['🧈', '버터', 'Butter', 'バター'],
    salt: ['🧂', '소금', 'Salt', '塩'],
    carrot: ['🥕', '당근', 'Carrot', '人参'],
    chicken: ['🍗', '닭고기', 'Chicken', '鶏肉'],
    honey: ['🍯', '꿀', 'Honey', '蜂蜜'],
    grain: ['🍚', '밥', 'Rice', 'ご飯'],
    tuna: ['🐟', '참치', 'Tuna', 'ツナ'],
    flour: ['🥣', '반죽', 'Batter', '生地'],
    squid: ['🦑', '오징어', 'Squid', 'いか'],
    beef: ['🥩', '소고기', 'Beef', '牛肉'],
    grill: ['🔥', '굽기', 'Grill', '焼く'],
    fry: ['🍳', '튀기기', 'Fry', '揚げる'],
    flip: ['↻', '뒤집기', 'Flip', '返す'],
    roll: ['🌀', '말기', 'Roll', '巻く'],
    stir: ['🥄', '볶기', 'Sauté', '炒める']
  };

  function order(steps, ...taste) {
    return {steps: steps.split(' '), taste};
  }

  function dish(level, name, img, price, patience, ...variants) {
    return {level, name, img, price, patience, variants};
  }

  // Dish order also indexes the finished plate artwork. Both versions of
  // each order use exactly the same tray ingredients.
  const dishes = [
    dish(0, ['떡꼬치', 'Tteok stick', '餅串'], food(2), 70, 35,
      order('rice grill', '바삭한 떡', 'Crisp tteok', 'カリッとお餅'),
      order('rice sauce', '양념 불맛', 'Charred glaze', 'たれを香ばしく')),
    dish(0, ['어묵탕', 'Fish soup', 'おでん'], food(1), 75, 35,
      order('soup fish', '깊은 육수', 'Rich broth', '深いだし'),
      order('fish onion', '아삭한 파', 'Fresh scallion', 'ねぎはシャキッと')),
    dish(0, ['군만두', 'Pan mandu', '焼き餃子'], ing(5), 80, 34,
      order('dumpling grill', '노릇한 만두', 'Crispy mandu', 'パリッと餃子'),
      order('dumpling garlic', '마늘 얹기', 'Garlic touch', 'にんにく添え')),
    dish(0, ['콘치즈', 'Cheesy corn', 'チーズコーン'], '🌽', 75, 35,
      order('corn cheese', '쭉 늘어나는 치즈', 'Gooey cheese', 'とろけるチーズ'),
      order('corn grill', '노릇한 콘치즈', 'Toasted corn', 'こんがりコーン')),
    dish(0, ['버터감자', 'Butter spud', 'じゃがバター'], '🥔', 75, 35,
      order('potato grill butter', '버터 한 조각', 'Butter on top', '仕上げにバター'),
      order('potato butter grill', '노릇한 버터', 'Brown butter', '焦がしバター')),
    dish(0, ['버섯구이', 'Grilled caps', '焼ききのこ'], ing(11), 80, 35,
      order('mushroom grill salt', '소금 솔솔', 'Salt on top', '塩をひと振り'),
      order('mushroom salt grill', '속까지 짭짤', 'Salted through', '下味しっかり')),

    dish(1, ['치즈떡볶이', 'Cheese tteok', 'チーズ餅'], food(0), 135, 37,
      order('water sauce rice cheese', '치즈 토핑', 'Cheese on top', 'チーズをのせて'),
      order('water sauce cheese rice', '치즈 섞은 소스', 'Cheese sauce', 'チーズソース')),
    dish(1, ['모둠튀김', 'Fritters', '揚げ物'], ing(10), 155, 36,
      order('shrimp seaweed dumpling fry', '새우 더 바삭', 'Crispy shrimp', 'えびをカリッと'),
      order('dumpling seaweed shrimp fry', '만두 더 바삭', 'Crispy mandu', '餃子をカリッと')),
    dish(1, ['해물라면', 'Shrimp ramen', '海鮮麺'], food(4), 240, 40,
      order('water noodle shrimp egg', '반숙 달걀', 'Soft yolk', '半熟卵'),
      order('water egg shrimp noodle', '완숙 달걀', 'Firm yolk', '固ゆで卵')),
    dish(1, ['소떡꼬치', 'Sotteok', 'ソトク串'], food(2), 145, 38,
      order('rice sausage grill sauce', '소스 듬뿍', 'Saucy finish', 'たれたっぷり'),
      order('rice sausage sauce grill', '양념 불맛', 'Charred glaze', 'たれを香ばしく')),
    dish(1, ['달걀말이', 'Egg roll', '卵焼き'], '🍳', 140, 38,
      order('egg carrot roll cheese', '치즈 토핑', 'Cheese on top', 'チーズをのせて'),
      order('egg carrot cheese roll', '치즈 속살', 'Cheese inside', 'チーズを中に')),
    dish(1, ['양념치킨', 'Hot chicken', '甘辛チキン'], '🍗', 160, 38,
      order('chicken fry sauce honey', '달콤한 첫맛', 'Honey finish', '仕上げに蜂蜜'),
      order('chicken fry honey sauce', '매콤한 첫맛', 'Spicy finish', '仕上げに辛みそ')),

    dish(2, ['순대볶음', 'Hot soondae', 'スンデ炒め'], ing(14), 250, 43,
      order('sundae cabbage sauce stir onion', '아삭한 파', 'Fresh scallion', 'ねぎはシャキッと'),
      order('onion cabbage sundae sauce stir', '달큰한 파', 'Sweet scallion', 'ねぎも炒めて')),
    dish(2, ['새우볶음밥', 'Shrimp rice', 'えび炒飯'], '🍤', 250, 43,
      order('shrimp egg grain stir onion', '파 고명', 'Scallion on top', 'ねぎをのせて'),
      order('onion shrimp egg grain stir', '파기름 향', 'Scallion oil', 'ねぎ油で')),
    dish(2, ['부대찌개', 'Army stew', 'プデチゲ'], food(5), 280, 46,
      order('soup sauce sausage cabbage noodle cheese', '치즈 토핑', 'Cheese on top', 'チーズをのせて'),
      order('soup sauce cheese cabbage sausage noodle', '진한 치즈 국물', 'Cheesy broth', 'チーズを溶かして')),
    dish(2, ['치즈김밥', 'Kimbap', 'チーズ巻き'], food(3), 245, 43,
      order('grain tuna carrot roll cheese', '치즈 토핑', 'Cheese on top', 'チーズをのせて'),
      order('grain carrot tuna cheese roll', '치즈 속살', 'Cheese inside', 'チーズを中に')),
    dish(2, ['해물파전', 'Pajeon', '海鮮チヂミ'], '🦑', 270, 46,
      order('flour onion shrimp squid flip salt', '소금 솔솔', 'Salt on top', '塩をひと振り'),
      order('flour salt onion squid shrimp flip', '짭짤한 반죽', 'Salted batter', '生地に塩を')),
    dish(2, ['불고기전골', 'Beef pot', '牛肉鍋'], '🍲', 280, 46,
      order('soup garlic cabbage mushroom onion beef', '연한 소고기', 'Tender beef', 'お肉は柔らかく'),
      order('soup beef garlic cabbage mushroom onion', '진한 고기 국물', 'Rich beef broth', '濃い牛だし')),

    // 추가 다양화 요리 (18~26번)
    dish(0, ['달걀후라이', 'Fried egg', '目玉焼き'], '🍳', 65, 35,
      order('egg grill', '반숙 노른자', 'Runny yolk', '半熟卵'),
      order('egg salt', '짭짤한 완숙', 'Salted yolk', '塩味しっかり')),
    dish(0, ['매운어묵꼬치', 'Spicy oden', '辛おでん'], '🍢', 75, 35,
      order('fish sauce', '칼칼한 양념', 'Spicy glaze', 'ピリ辛だれ'),
      order('fish soup', '따끈한 국물', 'Warm broth', 'あたたかい出汁')),
    dish(0, ['배추전', 'Cabbage jeon', '白菜チヂミ'], '🥬', 85, 36,
      order('flour cabbage fry', '바삭한 가장자리', 'Crispy edge', 'カリッと端まで'),
      order('cabbage flour salt', '담백한 맛', 'Light & savory', 'あっさり塩味')),

    dish(1, ['매콤라볶이', 'Rabokki', 'ラッポッキ'], '🍜', 155, 38,
      order('water noodle sauce rice', '꼬들꼬들 면발', 'Chewy noodles', 'コシのある麺'),
      order('water rice sauce noodle', '쫀득한 떡', 'Chewy tteok', 'もちもちお餅')),
    dish(1, ['버터갈릭새우', 'Garlic shrimp', 'ガーリックシュリンプ'], '🦐', 165, 39,
      order('shrimp butter garlic grill', '고소한 버터향', 'Buttery aroma', 'バターの香り'),
      order('shrimp garlic butter grill', '진한 마늘풍미', 'Rich garlic', '濃厚ガーリック')),
    dish(1, ['마늘간장치킨', 'Garlic chicken', 'にんにくチキン'], '🍗', 170, 39,
      order('chicken garlic fry honey', '달달한 꿀마늘', 'Sweet honey', '甘いにんにく'),
      order('chicken fry garlic salt', '바삭한 마늘소금', 'Crispy garlic', 'カリッと塩味')),

    dish(2, ['소고기볶음밥', 'Beef rice', '牛肉炒飯'], '🥩', 260, 44,
      order('beef grain onion garlic stir', '불맛 가득', 'Smoky wok', '香ばしい炒め'),
      order('beef garlic onion grain stir', '마늘 풍미', 'Garlic aroma', 'にんにく風味')),
    dish(2, ['오징어볶음', 'Spicy squid', 'イカ炒め'], '🦑', 270, 45,
      order('squid cabbage onion sauce stir', '매콤달콤 양념', 'Sweet & spicy', '甘辛だれ'),
      order('squid sauce onion cabbage stir', '쫄깃한 오징어', 'Tender squid', 'ぷりぷりイカ')),
    dish(2, ['통새우전골', 'Shrimp stew', 'えび鍋'], '🍲', 295, 47,
      order('soup shrimp dumpling mushroom noodle cheese', '치즈 듬뿍', 'Extra cheese', 'チーズたっぷり'),
      order('soup shrimp mushroom dumpling cheese noodle', '시원한 해물육수', 'Fresh seafood', '旨味だし'))
  ];

  window.pochaMenu = {items, dishes};
})();
