// 화면의 글. 언어를 더할 때는 여기에 한 묶음을 더한다. 한국어 스테이지와 막 이름은 acts.js에 있다.
// stages: 스테이지마다 "이름|막|막…". {}에는 이름이나 숫자가 들어간다.
export const WORDS = {
  ko: {
    play: "내려가기", ranks: "순위 보기", lean: "기울이기", down: "↓ 누른 채 ← →", drift: "미끄러지기, 놓으면 가속", space: "스페이스", jump: "뛰어넘기", tuck: "몸 낮춰 빠르게", zap: "번개 쓰기, 잠깐 광속", light: "빛 50개", charge: "번개 하나 채워짐",
    drag: "대고 좌우로", follow: "손가락 따라 움직이기", two: "두 손가락", up: "위로 밀기", bolt: "아래 번개", flash: "잠깐 광속",
    paused: "멈춤", resume: "이어서 타기", home: "스테이지 고르기", ended: "도착", save: "이름 남기기", again: "다시 내려가기", close: "닫기", name: ", 이름 (15글자까지)", send: "남기기", open: "이름, 국기, 동네는 누구나 볼 수 있습니다. 셋이 모두 같으면 가장 빠른 기록만 남습니다.", flag: "국기", noflag: "고르지 않음",
    screen: "LightFall 게임 화면", stages: "스테이지", use: "번개 쓰기", pause: "멈추기", sound: "소리", music: "음악", effects: "효과음",
    sec: "{}초", time: "내려온 시간", got: "모은 빛", hits: "부딪힘", best: "가장 빠른 기록", ranking: "{} 순위", mine: "이번 기록 {}", world: "전세계", place: "{}위", out: "이번에는 100위 안에 들지 못했습니다.", check: "순위를 확인하는 중", load: "불러오는 중", empty: "아직 기록이 없습니다. 첫 이름을 남겨 보세요.",
    offline: "순위 서버에 닿지 않습니다. 잠시 뒤에 다시 해 주세요.", missed: "이번 판은 순위 서버에 닿지 않아 순위를 매기지 못했습니다.", busy: "잠시 뒤에 다시 해 주세요.", stale: "게임이 새로 바뀌었습니다. 새로고침한 뒤 다시 타 주세요.", late: "이미 남겼거나, 남길 수 있는 시간이 지났습니다.", bad: "기록을 확인하지 못했습니다.", noname: "이름을 적어 주세요.", long: "이름은 15글자까지 적을 수 있습니다.",
  },
  en: {
    play: "Drop in", ranks: "Leaderboard", lean: "Lean", down: "Hold ↓ and ← →", drift: "Slide, release to boost", space: "Space", jump: "Jump", tuck: "Tuck for speed", zap: "Use a bolt: a burst of light speed", light: "50 lights", charge: "Fill one bolt",
    drag: "Touch and drag", follow: "Follow your finger", two: "Two fingers", up: "Swipe up", bolt: "Bolt below", flash: "A burst of light speed",
    paused: "Paused", resume: "Keep riding", home: "Choose a stage", ended: "Arrived", save: "Save my name", again: "Ride again", close: "Close", name: " · Name (up to 15 characters)", send: "Save", open: "Anyone can see your name and flag. For the same name and flag, only the fastest time is kept.", flag: "Flag", noflag: "No flag",
    screen: "LightFall game screen", stages: "Stages", use: "Use a bolt", pause: "Pause", sound: "Sound", music: "Music", effects: "Effects",
    sec: "{} s", time: "Time", got: "Lights", hits: "Crashes", best: "Best time", ranking: "{}: Leaderboard", mine: "This run: {}", world: "World", place: "#{}", out: "This run didn't make the top 100.", check: "Checking your rank", load: "Loading", empty: "No times yet. Be the first to leave your name.",
    offline: "Can't reach the leaderboard. Please try again in a moment.", missed: "The leaderboard couldn't be reached, so this run wasn't ranked.", busy: "Please try again in a moment.", stale: "The game has been updated. Refresh the page and ride again.", late: "This run was already saved, or it's too late to save it.", bad: "This run couldn't be verified.", noname: "Please enter a name.", long: "Names can be up to 15 characters.",
    names: ["Star Hill|Starry Night|Sky in the Gap|Full Speed|Heat|Big Moon|Dawn Mist|Aquarium|Deep Space|Flash", "Neon Desert|Neon Strip|Meteor Show|Sandstorm|Hurricane|Fountain Show|Jackpot", "Alley Sky|Alley at Dusk|Sleepy Sun|Strange Planet|Penguin Aquarium|Itaewon in the Rain|Moon Rabbit and Lanterns", "Dawn Mountain Road|Before Dawn|Forest Road|Thick Fog|Daybreak|The Sea Opens|Red Leaf Forest|Hill above the Clouds|Field of Reeds", "Street of Painted Stars|Dark Old Street|Starlight on the River|Cypress Road|Hand in Hand at Night|Swirling Night|Sun over Yellow Fields", "Cloudburst Hill|Green Hill|Cloudburst|Red Planet|Toy Dinosaur|Moon Rabbit|Rainbow", "Mirror Desert|Underground Parking|Parking Lot Sea|Frozen Sea|Department Store|To the Exit|Aurora"],
    next: "Next: {}",
  },
  ja: {
    play: "滑り出す", ranks: "ランキング", lean: "体を傾ける", down: "↓ を押しながら ← →", drift: "スライド、離すと加速", space: "スペース", jump: "ジャンプ", tuck: "低い姿勢で加速", zap: "稲妻を使う、一瞬だけ光速", light: "光を50個", charge: "稲妻が1つたまる",
    drag: "触れて左右へ", follow: "指についてくる", two: "2本指", up: "上にスワイプ", bolt: "下の稲妻", flash: "一瞬だけ光速",
    paused: "一時停止", resume: "続ける", home: "ステージを選ぶ", ended: "到着", save: "名前を残す", again: "もう一度滑る", close: "閉じる", name: "・名前（15文字まで）", send: "残す", open: "名前と国旗は誰でも見ることができます。名前と国旗が同じ場合は、いちばん速い記録だけが残ります。", flag: "国旗", noflag: "選ばない",
    screen: "LightFall ゲーム画面", stages: "ステージ", use: "稲妻を使う", pause: "一時停止", sound: "サウンド", music: "音楽", effects: "効果音",
    sec: "{}秒", time: "タイム", got: "集めた光", hits: "衝突", best: "ベストタイム", ranking: "{} ランキング", mine: "今回の記録 {}", world: "世界", place: "{}位", out: "今回は100位以内に入りませんでした。", check: "順位を確認しています", load: "読み込み中", empty: "まだ記録がありません。最初の名前を残してみませんか。",
    offline: "ランキングに接続できません。少したってからもう一度お試しください。", missed: "ランキングに接続できず、今回の順位は付きませんでした。", busy: "少したってからもう一度お試しください。", stale: "ゲームが更新されました。ページを再読み込みして、もう一度滑ってください。", late: "すでに残したか、残せる時間が過ぎています。", bad: "記録を確認できませんでした。", noname: "名前を入力してください。", long: "名前は15文字までです。",
    names: ["星の丘|星夜|すき間の空|疾走|熱|大きな月|夜明けの霧|水族館|はるかな宇宙|閃光", "ネオンの砂漠|ネオン街|流星群ショー|砂嵐|ハリケーン|噴水ショー|ジャックポット", "路地の空|夕暮れの路地|眠たい太陽|不思議な惑星|ペンギン水族館|雨の梨泰院|月うさぎと天灯", "夜明けの山道|夜明け前|森の道|深い霧|日の出のころ|海がひらける|紅葉の森|雲の上の丘|葦の原", "星を描く通り|暗い旧市街|川辺の星月夜|糸杉の道|手をつないで歩く夜|渦巻く夜|黄色い野の太陽", "夕立の丘|緑の丘|夕立|赤い惑星|恐竜のぬいぐるみ|月うさぎ|虹", "鏡の砂漠|地下駐車場|海になった駐車場|氷の海|デパート|出口へ|オーロラ"],
    next: "次は「{}」",
  },
  "zh-Hans": {
    play: "出发", ranks: "排行榜", lean: "倾斜身体", down: "按住 ↓ 再按 ← →", drift: "侧滑，松开后加速", space: "空格", jump: "跳跃", tuck: "压低身体加速", zap: "使用闪电，瞬间光速", light: "50 个光点", charge: "充满一道闪电",
    drag: "按住左右滑动", follow: "跟随手指移动", two: "双指按住", up: "向上滑", bolt: "下方的闪电", flash: "瞬间光速",
    paused: "已暂停", resume: "继续", home: "选择关卡", ended: "到达", save: "留下名字", again: "再滑一次", close: "关闭", name: " · 名字（最多 15 个字）", send: "保存", open: "所有人都能看到你的名字和旗帜。名字和旗帜都相同时，只保留最快的成绩。", flag: "旗帜", noflag: "不选择",
    screen: "LightFall 游戏画面", stages: "关卡", use: "使用闪电", pause: "暂停", sound: "声音", music: "音乐", effects: "音效",
    sec: "{} 秒", time: "用时", got: "收集的光", hits: "碰撞", best: "最快成绩", ranking: "{} 排行榜", mine: "本次成绩 {}", world: "全球", place: "第 {} 名", out: "这次没有进入前 100 名。", check: "正在查询排名", load: "加载中", empty: "还没有成绩。来留下第一个名字吧。",
    offline: "无法连接排行榜，请稍后再试。", missed: "无法连接排行榜，本次成绩没有排名。", busy: "请稍后再试。", stale: "游戏已更新，请刷新页面后再滑一次。", late: "成绩已保存，或已超过可保存的时间。", bad: "无法验证本次成绩。", noname: "请输入名字。", long: "名字最多 15 个字。",
    names: ["星之丘|星夜|缝隙中的天空|疾驰|热浪|大月亮|晨雾|水族馆|遥远宇宙|闪光", "霓虹沙漠|霓虹大道|流星雨秀|沙尘暴|飓风|喷泉秀|头奖", "小巷天空|黄昏小巷|困倦的太阳|奇异行星|企鹅水族馆|雨中梨泰院|月兔与天灯", "黎明山路|破晓之前|林间路|浓雾|天亮时分|大海展开|红叶林|云上山丘|芦苇荡", "描绘星星的街道|昏暗的老街|河畔星夜|丝柏路|牵手漫步的夜|旋涡之夜|黄色原野的太阳", "骤雨山丘|绿色山丘|骤雨|红色星球|恐龙玩偶|月兔|彩虹", "镜面沙漠|地下停车场|变成海的停车场|冰封之海|百货商店|走向出口|极光"],
    next: "下一关：{}",
  },
  "zh-Hant": {
    play: "出發", ranks: "排行榜", lean: "傾斜身體", down: "按住 ↓ 再按 ← →", drift: "側滑，放開後加速", space: "空白鍵", jump: "跳躍", tuck: "壓低身體加速", zap: "使用閃電，瞬間光速", light: "50 個光點", charge: "充滿一道閃電",
    drag: "按住左右滑動", follow: "跟著手指移動", two: "雙指按住", up: "向上滑", bolt: "下方的閃電", flash: "瞬間光速",
    paused: "已暫停", resume: "繼續", home: "選擇關卡", ended: "抵達", save: "留下名字", again: "再滑一次", close: "關閉", name: " · 名字（最多 15 個字）", send: "儲存", open: "所有人都看得到你的名字和旗幟。名字和旗幟都相同時，只保留最快的成績。", flag: "旗幟", noflag: "不選擇",
    screen: "LightFall 遊戲畫面", stages: "關卡", use: "使用閃電", pause: "暫停", sound: "聲音", music: "音樂", effects: "音效",
    sec: "{} 秒", time: "時間", got: "收集的光", hits: "碰撞", best: "最快成績", ranking: "{} 排行榜", mine: "本次成績 {}", world: "全球", place: "第 {} 名", out: "這次沒有進入前 100 名。", check: "正在查詢排名", load: "載入中", empty: "還沒有成績。來留下第一個名字吧。",
    offline: "無法連上排行榜，請稍後再試。", missed: "無法連上排行榜，本次成績沒有排名。", busy: "請稍後再試。", stale: "遊戲已更新，請重新整理頁面後再滑一次。", late: "成績已儲存，或已超過可儲存的時間。", bad: "無法驗證本次成績。", noname: "請輸入名字。", long: "名字最多 15 個字。",
    names: ["星之丘|星夜|縫隙中的天空|疾馳|熱浪|大月亮|晨霧|水族館|遙遠宇宙|閃光", "霓虹沙漠|霓虹大道|流星雨秀|沙塵暴|颶風|噴泉秀|頭獎", "小巷天空|黃昏小巷|愛睏的太陽|奇異行星|企鵝水族館|雨中梨泰院|月兔與天燈", "黎明山路|破曉之前|林間路|濃霧|天亮時分|大海展開|紅葉林|雲上山丘|蘆葦叢", "描繪星星的街道|昏暗的老街|河畔星夜|絲柏路|牽手漫步的夜|漩渦之夜|黃色原野的太陽", "驟雨山丘|綠色山丘|驟雨|紅色星球|恐龍玩偶|月兔|彩虹", "鏡面沙漠|地下停車場|變成海的停車場|冰封之海|百貨公司|走向出口|極光"],
    next: "下一關：{}",
  },
  de: {
    play: "Losfahren", ranks: "Rangliste", lean: "Lehnen", down: "↓ halten und ← →", drift: "Sliden, loslassen für Schub", space: "Leertaste", jump: "Springen", tuck: "Ducken für mehr Tempo", zap: "Blitz: kurz Lichttempo", light: "50 Lichter", charge: "Füllen einen Blitz",
    drag: "Halten und ziehen", follow: "Folgt dem Finger", two: "Zwei Finger", up: "Nach oben wischen", bolt: "Blitz unten", flash: "Kurz Lichttempo",
    paused: "Pause", resume: "Weiterfahren", home: "Strecke wählen", ended: "Angekommen", save: "Namen eintragen", again: "Noch einmal", close: "Schließen", name: " · Name (bis 15 Zeichen)", send: "Eintragen", open: "Name und Flagge sind für alle sichtbar. Bei gleichem Namen und gleicher Flagge bleibt nur die schnellste Zeit.", flag: "Flagge", noflag: "Keine Flagge",
    screen: "LightFall Spielansicht", stages: "Strecken", use: "Blitz einsetzen", pause: "Pause", sound: "Ton", music: "Musik", effects: "Effekte",
    sec: "{} s", time: "Zeit", got: "Lichter", hits: "Zusammenstöße", best: "Bestzeit", ranking: "{}: Rangliste", mine: "Diese Fahrt: {}", world: "Weltweit", place: "Platz {}", out: "Diesmal hat es nicht für die Top 100 gereicht.", check: "Platzierung wird geprüft", load: "Wird geladen", empty: "Noch keine Zeiten. Trag dich als Erstes ein.",
    offline: "Die Rangliste ist nicht erreichbar. Bitte versuch es gleich noch einmal.", missed: "Die Rangliste war nicht erreichbar, daher zählt diese Fahrt nicht.", busy: "Bitte versuch es gleich noch einmal.", stale: "Das Spiel wurde aktualisiert. Lade die Seite neu und fahr noch einmal.", late: "Diese Fahrt ist schon eingetragen oder die Zeit dafür ist abgelaufen.", bad: "Diese Fahrt konnte nicht geprüft werden.", noname: "Bitte gib einen Namen ein.", long: "Namen dürfen höchstens 15 Zeichen haben.",
    names: ["Sternenhügel|Sternennacht|Himmel im Spalt|Vollgas|Hitze|Großer Mond|Morgennebel|Aquarium|Ferner Weltraum|Lichtblitz", "Neonwüste|Neonmeile|Meteorschauer|Sandsturm|Hurrikan|Fontänenshow|Jackpot", "Gassenhimmel|Gasse in der Dämmerung|Schläfrige Sonne|Seltsamer Planet|Pinguin-Aquarium|Itaewon im Regen|Mondhase und Laternen", "Bergstraße im Morgengrauen|Vor der Dämmerung|Waldweg|Dichter Nebel|Tagesanbruch|Das Meer öffnet sich|Roter Blätterwald|Hügel über den Wolken|Schilffeld", "Straße der gemalten Sterne|Dunkle Altstadt|Sternennacht am Fluss|Zypressenweg|Hand in Hand durch die Nacht|Wirbelnde Nacht|Sonne über gelben Feldern", "Hügel im Wolkenbruch|Grüner Hügel|Wolkenbruch|Roter Planet|Plüschdino|Mondhase|Regenbogen", "Spiegelwüste|Tiefgarage|Parkhaus im Meer|Eismeer|Kaufhaus|Zum Ausgang|Polarlicht"],
    next: "Weiter: {}",
  },
  fr: {
    play: "S'élancer", ranks: "Classement", lean: "Se pencher", down: "Maintenir ↓ et ← →", drift: "Glisser, relâcher pour accélérer", space: "Espace", jump: "Sauter", tuck: "Se baisser pour accélérer", zap: "Éclair : vitesse lumière", light: "50 lumières", charge: "Remplissent un éclair",
    drag: "Toucher et glisser", follow: "Suit le doigt", two: "Deux doigts", up: "Glisser vers le haut", bolt: "Éclair en bas", flash: "Vitesse lumière",
    paused: "Pause", resume: "Reprendre", home: "Choisir une piste", ended: "Arrivée", save: "Laisser mon nom", again: "Recommencer", close: "Fermer", name: " · Nom (15 caractères max.)", send: "Valider", open: "Votre nom et votre drapeau sont visibles par tous. À nom et drapeau identiques, seul le meilleur temps est gardé.", flag: "Drapeau", noflag: "Aucun drapeau",
    screen: "Écran de jeu LightFall", stages: "Pistes", use: "Utiliser un éclair", pause: "Mettre en pause", sound: "Son", music: "Musique", effects: "Effets",
    sec: "{} s", time: "Temps", got: "Lumières", hits: "Chocs", best: "Meilleur temps", ranking: "{} : classement", mine: "Cette descente : {}", world: "Monde", place: "n° {}", out: "Pas dans les 100 premiers cette fois.", check: "Vérification du classement", load: "Chargement", empty: "Aucun temps pour l'instant. Laissez le premier nom.",
    offline: "Classement injoignable. Réessayez dans un instant.", missed: "Classement injoignable : cette descente n'a pas été classée.", busy: "Réessayez dans un instant.", stale: "Le jeu a été mis à jour. Actualisez la page et recommencez.", late: "Descente déjà enregistrée, ou délai dépassé.", bad: "Cette descente n'a pas pu être vérifiée.", noname: "Entrez un nom.", long: "Le nom peut compter 15 caractères au plus.",
    names: ["Colline aux étoiles|Nuit étoilée|Ciel entrouvert|Pleine vitesse|Chaleur|Grande lune|Brume de l'aube|Aquarium|Espace lointain|Éclat", "Désert de néon|Avenue des néons|Pluie de météores|Tempête de sable|Ouragan|Ballet de fontaines|Jackpot", "Ciel de ruelle|Ruelle au crépuscule|Soleil endormi|Étrange planète|Aquarium aux manchots|Itaewon sous la pluie|Lapin de lune et lanternes", "Route de montagne à l'aube|Avant l'aube|Chemin forestier|Brouillard épais|Point du jour|La mer s'ouvre|Forêt aux feuilles rouges|Colline au-dessus des nuages|Champ de roseaux", "Rue des étoiles peintes|Vieille rue sombre|Nuit étoilée sur le fleuve|Route des cyprès|Main dans la main, la nuit|Nuit tourbillonnante|Soleil sur les champs jaunes", "Colline de l’Averse|Colline verte|Averse|Planète rouge|Dinosaure en peluche|Lapin de lune|Arc-en-ciel", "Désert Miroir|Parking souterrain|Parking sous la mer|Mer de glace|Grand magasin|Vers la sortie|Aurore boréale"],
    next: "Suite : {}",
  },
  es: {
    play: "Empezar", ranks: "Clasificación", lean: "Inclinarse", down: "Mantén ↓ y ← →", drift: "Derrapa y suelta para acelerar", space: "Espacio", jump: "Saltar", tuck: "Agáchate y ve más rápido", zap: "Rayo: un instante a la velocidad de la luz", light: "50 luces", charge: "Cargan un rayo",
    drag: "Toca y arrastra", follow: "Sigue tu dedo", two: "Dos dedos", up: "Desliza hacia arriba", bolt: "Rayo de abajo", flash: "Velocidad de la luz",
    paused: "Pausa", resume: "Continuar", home: "Elegir pista", ended: "Llegada", save: "Dejar mi nombre", again: "Otra vez", close: "Cerrar", name: " · Nombre (máx. 15 caracteres)", send: "Guardar", open: "Cualquiera puede ver tu nombre y tu bandera. Con el mismo nombre y bandera solo se guarda el mejor tiempo.", flag: "Bandera", noflag: "Sin bandera",
    screen: "Pantalla de juego de LightFall", stages: "Pistas", use: "Usar un rayo", pause: "Pausar", sound: "Sonido", music: "Música", effects: "Efectos",
    sec: "{} s", time: "Tiempo", got: "Luces", hits: "Choques", best: "Mejor tiempo", ranking: "{}: clasificación", mine: "Esta bajada: {}", world: "Mundo", place: "n.º {}", out: "Esta vez no has entrado entre los 100 primeros.", check: "Comprobando tu puesto", load: "Cargando", empty: "Aún no hay tiempos. Deja el primer nombre.",
    offline: "No se puede conectar con la clasificación. Inténtalo en un momento.", missed: "No se pudo conectar con la clasificación y esta bajada no cuenta.", busy: "Inténtalo de nuevo en un momento.", stale: "El juego se ha actualizado. Recarga la página y vuelve a bajar.", late: "Esta bajada ya se guardó o se acabó el plazo.", bad: "No se pudo verificar esta bajada.", noname: "Escribe un nombre.", long: "El nombre puede tener hasta 15 caracteres.",
    names: ["Colina de estrellas|Noche estrellada|Cielo entreabierto|A toda velocidad|Calor|Luna grande|Niebla del alba|Acuario|Espacio lejano|Destello", "Desierto de neón|Avenida de neón|Lluvia de meteoros|Tormenta de arena|Huracán|Baile de fuentes|Premio gordo", "Cielo del callejón|Callejón al atardecer|Sol dormilón|Planeta extraño|Acuario de pingüinos|Itaewon bajo la lluvia|Conejo lunar y farolillos", "Montaña al alba|Antes del alba|Camino del bosque|Niebla espesa|Amanecer|El mar se abre|Bosque de hojas rojas|Colina sobre las nubes|Campo de juncos", "Calle de las estrellas pintadas|Vieja calle oscura|Noche estrellada en el río|Camino de cipreses|De la mano en la noche|Noche en remolino|Sol sobre campos amarillos", "Colina del Aguacero|Colina verde|Aguacero|Planeta rojo|Dinosaurio de peluche|Conejo lunar|Arcoíris", "Desierto Espejo|Aparcamiento subterráneo|Aparcamiento bajo el mar|Mar de hielo|Grandes almacenes|Hacia la salida|Aurora"],
    next: "Siguiente: {}",
  },
  pt: {
    play: "Descer", ranks: "Ranking", lean: "Inclinar", down: "Segure ↓ e ← →", drift: "Deslize e solte para acelerar", space: "Espaço", jump: "Pular", tuck: "Agache para ir mais rápido", zap: "Raio: um instante na velocidade da luz", light: "50 luzes", charge: "Carregam um raio",
    drag: "Toque e arraste", follow: "Segue o seu dedo", two: "Dois dedos", up: "Deslize para cima", bolt: "Raio embaixo", flash: "Velocidade da luz",
    paused: "Pausa", resume: "Continuar", home: "Escolher pista", ended: "Chegada", save: "Deixar meu nome", again: "De novo", close: "Fechar", name: " · Nome (até 15 caracteres)", send: "Salvar", open: "Todos podem ver o seu nome e a sua bandeira. Com nome e bandeira iguais, fica só o melhor tempo.", flag: "Bandeira", noflag: "Sem bandeira",
    screen: "Tela do jogo LightFall", stages: "Pistas", use: "Usar um raio", pause: "Pausar", sound: "Som", music: "Música", effects: "Efeitos",
    sec: "{} s", time: "Tempo", got: "Luzes", hits: "Batidas", best: "Melhor tempo", ranking: "{}: ranking", mine: "Esta descida: {}", world: "Mundo", place: "{}º", out: "Desta vez não entrou no top 100.", check: "Verificando a posição", load: "Carregando", empty: "Ainda não há tempos. Deixe o primeiro nome.",
    offline: "Não foi possível acessar o ranking. Tente de novo em instantes.", missed: "O ranking não respondeu e esta descida não foi classificada.", busy: "Tente de novo em instantes.", stale: "O jogo foi atualizado. Recarregue a página e desça de novo.", late: "Esta descida já foi salva ou o prazo acabou.", bad: "Não foi possível verificar esta descida.", noname: "Digite um nome.", long: "O nome pode ter até 15 caracteres.",
    names: ["Colina das estrelas|Noite estrelada|Céu entreaberto|A toda velocidade|Calor|Lua grande|Névoa da madrugada|Aquário|Espaço distante|Clarão", "Deserto de neon|Avenida de neon|Chuva de meteoros|Tempestade de areia|Furacão|Show das fontes|Jackpot", "Céu do beco|Beco ao entardecer|Sol sonolento|Planeta estranho|Aquário de pinguins|Itaewon na chuva|Coelho da lua e lanternas", "Montanha ao amanhecer|Antes do amanhecer|Estrada na mata|Névoa densa|Raiar do dia|O mar se abre|Floresta de folhas vermelhas|Colina acima das nuvens|Campo de juncos", "Rua das estrelas pintadas|Velha rua escura|Noite estrelada no rio|Estrada dos ciprestes|De mãos dadas na noite|Noite em redemoinho|Sol nos campos amarelos", "Colina do Aguaceiro|Colina verde|Aguaceiro|Planeta vermelho|Dinossauro de pelúcia|Coelho da lua|Arco-íris", "Deserto Espelho|Estacionamento subterrâneo|Estacionamento no mar|Mar de gelo|Loja de departamentos|Rumo à saída|Aurora"],
    next: "Próxima: {}",
  },
  it: {
    play: "Parti", ranks: "Classifica", lean: "Inclinati", down: "Tieni ↓ e premi ← →", drift: "Scivola, lascia per accelerare", space: "Spazio", jump: "Salta", tuck: "Abbassati per andare più veloce", zap: "Fulmine: un attimo a velocità luce", light: "50 luci", charge: "Caricano un fulmine",
    drag: "Tocca e trascina", follow: "Segue il dito", two: "Due dita", up: "Scorri verso l'alto", bolt: "Fulmine in basso", flash: "Velocità luce",
    paused: "Pausa", resume: "Riprendi", home: "Scegli la pista", ended: "Arrivo", save: "Lascia il nome", again: "Ancora", close: "Chiudi", name: " · Nome (max 15 caratteri)", send: "Salva", open: "Tutti possono vedere il tuo nome e la tua bandiera. A parità di nome e bandiera resta solo il tempo migliore.", flag: "Bandiera", noflag: "Nessuna bandiera",
    screen: "Schermata di gioco di LightFall", stages: "Piste", use: "Usa un fulmine", pause: "Metti in pausa", sound: "Audio", music: "Musica", effects: "Effetti",
    sec: "{} s", time: "Tempo", got: "Luci", hits: "Urti", best: "Tempo migliore", ranking: "{}: classifica", mine: "Questa discesa: {}", world: "Mondo", place: "{}º", out: "Questa volta non sei tra i primi 100.", check: "Controllo della posizione", load: "Caricamento", empty: "Ancora nessun tempo. Lascia il primo nome.",
    offline: "Classifica non raggiungibile. Riprova tra poco.", missed: "Classifica non raggiungibile: questa discesa non è stata classificata.", busy: "Riprova tra poco.", stale: "Il gioco è stato aggiornato. Ricarica la pagina e riparti.", late: "Discesa già salvata o tempo scaduto.", bad: "Non è stato possibile verificare questa discesa.", noname: "Scrivi un nome.", long: "Il nome può avere al massimo 15 caratteri.",
    names: ["Collina delle stelle|Notte stellata|Cielo socchiuso|A tutta velocità|Calore|Grande luna|Nebbia dell'alba|Acquario|Spazio lontano|Bagliore", "Deserto al neon|Viale al neon|Pioggia di meteore|Tempesta di sabbia|Uragano|Giochi d'acqua|Jackpot", "Cielo nel vicolo|Vicolo al tramonto|Sole assonnato|Strano pianeta|Acquario dei pinguini|Itaewon sotto la pioggia|Coniglio lunare e lanterne", "Strada di montagna all'alba|Prima dell'alba|Strada nel bosco|Nebbia fitta|Primo chiarore|Si apre il mare|Bosco di foglie rosse|Colle sopra le nuvole|Campo di canne", "Via delle stelle dipinte|Vecchia via buia|Notte stellata sul fiume|Strada dei cipressi|Mano nella mano nella notte|Notte vorticosa|Sole sui campi gialli", "Collina dell’Acquazzone|Collina verde|Acquazzone|Pianeta rosso|Dinosauro di peluche|Coniglio lunare|Arcobaleno", "Deserto Specchio|Parcheggio sotterraneo|Parcheggio nel mare|Mare di ghiaccio|Grande magazzino|Verso l’uscita|Aurora"],
    next: "Prossima: {}",
  },
};

/** 브라우저가 알려 준 언어 차례에서 처음으로 아는 언어. 없으면 영어 → { key, tag } */
export function choose(tags) {
  for (const tag of tags) { const low = String(tag).toLowerCase(), key = low.startsWith("zh") ? (/hant|-(tw|hk|mo)\b/.test(low) ? "zh-Hant" : "zh-Hans") : low.split("-")[0]; if (Object.hasOwn(WORDS, key)) return { key, tag: String(tag) }; }
  return { key: "en", tag: "en" };
}
/** 도로 표지에 마일을 쓰는 나라인가 */
export const miles = (tag) => { try { return ["US", "GB", "LR"].includes(new Intl.Locale(tag).maximize().region); } catch { return false; } };
