const rows=[];
const source='https://disk.yandex.ru/i/PmgpY0oCmgTu4';
function add(en,name,type,extra){rows.push({id:'cleric-'+en.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''),set:'cleric',en,name,type,icon:type==='monster'?'troll':type==='curse'?'curse':'star',rulesStatus:'partial',rulesSource:source,rulesNote:'Реализовано по прочитанным изображениям карт с поправками 2010+; сравнение всех современных печатей отдельно.',...extra})}
function item(en,name,bonus,slot,gold,extra={}){add(en,name,'item',{deck:'treasures',bonus,slot,gold,...extra})}
function special(en,name,effect,desc,extra={}){add(en,name,'special',{deck:'treasures',effect,desc,...extra})}
function monster(en,name,power,reward,extra){add(en,name,'monster',{deck:'doors',power,reward,levels:1,...extra})}
item('Awful Socks','Ужасные носки',4,'feet',200,{overSlot:true,awfulSocks:true,desc:'+4. Можно носить с другой обувкой; при её потере теряются и носки. Помогать может только другой владелец надетых Ужасных носков.'});
item('Casting Couch','Заклинательное ложе',0,'none',800,{big:true,couch:true,desc:'Большая. В начале боя можно стать также волшебником на этот бой: все преимущества и недостатки, −1 к смывке. Выбор до действий в бою.'});
item('Freudian Slippers','Опорки по Фрейду',0,'feet',600,{freudian:true,action:'freudian',desc:'Можно в любой момент выбрать, каким полом считаться. Это не настоящая смена пола: не снимает и не вызывает связанные со сменой пола эффекты.'});
item('Gnomex Suit','Гномексовый комбез',4,'body',600,{requires:['Gnome'],overSlot:true,desc:'+4, броня только для гнома. Можно носить поверх другой брони; при её потере теряется и комбез.'});
item('Magnificent Hat','Шапка величия',2,'head',900,{curseReflect:true,desc:'+2. Направленное на тебя проклятие получает другой игрок с наименьшим броском кубика. При равенстве претенденты перебрасывают.'});
item('Slay Bells','Убенцы',3,'hand',400,{hands:1,requires:['Bard'],desc:'+3, одна рука. Только барду.'});
item('The Occasionally Reliable Amulet','Временами надёжный амулет',0,'none',600,{curseAmulet:true,desc:'При проклятии брось кубик: 1–3 амулет сбрасывается, проклятие действует; 4–6 проклятие отменено; на 6 также +1 уровень (не победный).'});
item('The Other Ring','Другое кольцо',2,'none',1000,{action:'otherRingEscape',cancelCurse:true,desc:'+2. Можно смыться из любого боя автоматически ценой уровня; кольцо остаётся. Можно вместо этого сбросить как Хотельное кольцо против проклятия.'});
add('Hot Pepper Sauce','Острый соус','potion',{deck:'treasures',bonus:3,gold:300,isItem:true,isPotion:false,fire:true,hotPepper:true,desc:'Одноразовое: +3 стороне боя; +6, если в этом бою также используется Напалмовая палка или Зелье пламенного яда. Огненная атака.'});
add('Tasty Pie','Ароматерный пирог','potion',{deck:'treasures',bonus:2,gold:100,isItem:true,isPotion:false,identityPotionBonus:{identities:['Orc','Halfling'],bonus:4},desc:'Одноразовое: +2 любой стороне; +4, если среди бойцов есть орк или хафлинг.'});
special('Convenient Handles','Ухватистые ручки','handles','Прикрепи к большой шмотке из игры: она перестаёт быть большой. Ручки остаются с вещью и не переносятся.');
special('Monsters Are Busy','Занятые монстры','busy','В бою монстры отказываются драться. Бой кончается без наград. Затем каждый игрок может обменять карты повышения уровня на два открытых сокровища за каждую.',{deck:'doors'});
special('Deus Ex Machinegun','Расправедники','deus','В любом бою уничтожь всех монстров без уровней, сокровищ и нового обыска комнаты.');
special('Duck of Many Things','Раздаютка','duck','По порядку: отдай выбранную карту игроку слева, возьми выбранную карту у игрока справа, возьми верхнюю карту любого сброса, получи уровень и сбрось две карты.');
special('Dwarf Tossing','Дварфозаброс','dwarfToss','Если вне боя есть дварф, подбрось его: +6 любой стороне. Дварф ничего не теряет.');
add('Feline Intervention','Котошественное вмешательство','die',{deck:'treasures',action:'felineIntervention',desc:'После любого броска: все сыгранные карты изменения этого броска игнорируются; результат исходный, новые вмешательства прекращаются.'});
special('One Size Fits All','Универсальный размер','oneSize','Вне боя найди сверху сброса сокровищ первую носимую шмотку и получи её. Она игнорирует обычные ограничения расы, класса, пола и размера.');
special('Potion of Apathy','Зелье апатии','apathy','В любом бою выгони помощника: он теряет часть добычи и не может вмешиваться картами до конца этого боя.',{isItem:true,gold:1000});
special('Restraining Order','Запретительное постановление','restraining','Выбери соперника. Все его сыгранные карты текущего боя возвращаются ему в руку и перестают действовать. До конца твоего хода он не может применять на тебя новые карты.',{isItem:true,gold:100});
special('Semi-Final Strike','Недобивающий удар','semiFinal','В одном бою утрой бонус своей используемой неодноразовой шмотки. После боя брось кубик: на 6 сохрани вещь, иначе сбрось.');
special('Senseless Act of Kindness (GUAL)','Бессмысленный жест доброй воли','kindness','Получить обычный уровень либо дать уровень сопернику, который отдаст тебе свою шмотку с наибольшим боевым бонусом. Победного уровня нет.');
add('Steal The Credit (GUAL)','Укради почести','level',{deck:'treasures',levelCondition:'otherVictory',desc:'После победы другого манчкина получи 1 уровень. Победного уровня нет.'});
special('Take Me! Take Me!','Выбери меня!','takeMe','Когда игрок может попросить помощь, заставь его принять тебя без платы. Уровень эльфа за помощь сохраняется.',{isItem:true,gold:0});
special('The Dungeon Casino','Казино подземейцев','casino','В любой момент вне боя: сбрось 500 золотых шмотками и брось кубик. 1: −1 уровень; 2: убери одну свою карту из партии; 3–4: 1 сокровище; 5: 2; 6: 3. Сокровища открытые.');
for(const [en,name,key,desc]of [
 ['Curse! Clerical Error','Клирическая ошибка','clericalError','Последний монстр из сброса возвращается нежитью и атакует. Во время боя присоединяется к монстрам.'],
 ['Curse! Dwarven Ale','Дварфийский эль','dwarvenAle','+4 к силе в текущем или следующем бою; для дварфа −4 вместо +4.'],
 ['Curse! Dying Curse','Посмертная пакость','dying','Испытай непотребство последнего монстра из сброса без смывки.'],
 ['Curse! Hungry Backpack','Голодный рюкзак','backpack','В конце каждого своего хода перед раздачей лишних карт брось кубик и сбрось столько карт из руки. На 6 проклятие заканчивается без потери карт.'],
 ['Curse! Temporary Amnesia','Временная амнезия','amnesia','До самостоятельного убийства монстра или помощи в убийстве считайся человеком без класса. Карты рас и классов сохраняются, но не действуют.'],
 ['Curse! Tourist Trap','Капкан на туриста','tourist','Нельзя искать неприятности до следующей помощи в убийстве монстра.'],
 ['Curse! Trip Over Your Own Chest','Роковая запинка','trip','Остальные игроки, начиная слева, могут взять по одному открытому сокровищу.']
])add(en,name,'curse',{deck:'doors',clericCurse:key,desc});
monster('Bobble-Head','Трясоглав',2,1,{noFightRace:'Elf',noPursuitRace:['Elf'],badStuff:[{type:'orcDrawHand'}],desc:'Эльф не может сражаться с ним или помогать против него. Эльф просто сбрасывает монстра без наград. Непотребство: каждый орк в игре берёт одну случайную карту из твоей руки.'});
monster('Dryad','Дриада',9,3,{stripWizard:true,plant:true,badStuff:[{type:'loseBonusItems',above:2}],desc:'Каждый встретившийся с ней волшебник немедленно теряет свой класс волшебника. Непотребство: сбрось все шмотки, дающие тебе бонус больше +2.'});
monster('Dopplegangsters','Доппельгангстеры',10,3,{against:[{identity:'Bard',bonus:3}],badStuff:[{type:'dopplegangsters'}],desc:'+3 против бардов. Непотребство: потеряй две небольшие шмотки на выбор, остальные шмотки выбрось. Кому нужны лишние проблемы?'});
monster('Gummi Golem','Жвачный голем',4,2,{levelsOnly:true,badStuff:[{type:'sugarRush'}],desc:'Бой только уровнями, без шмоток и магических бонусов. Непотребство: в каждом чужом бою обязан предлагать бесплатную помощь, до следующего проигранного боя.'});
monster('Kali','Кали',20,5,{levels:2,against:[{identity:'Cleric',bonus:5}],twoWeaponsBonus:5,badStuff:[{type:'skipTurn'},{type:'death'}],desc:'+5 против клириков, ещё +5, если у бойца нет хотя бы двух собственных оружий. Непотребство: смерть и пропуск следующего хода. За убийство 2 уровня.'});
monster('Kamikaze Kobolds','Кобольды-камикадзе',7,2,{against:[{identity:'Wizard',bonus:3}],badStuff:[{type:'kobolds'}],desc:'+3 против волшебников. Непотребство: потеряй 2 шмотки на выбор; остальные игроки теряют по 1 на свой выбор.'});
monster('Pack Rat','Запасюк',3,1,{packRat:true,badStuff:[{type:'forcedSwap'}],desc:'Если у тебя нет шмоток в игре, можешь вместо боя выбрать одно из двух открытых сокровищ. Непотребство: сбрось самую дорогую шмотку из игры и возьми открытое сокровище.'});
monster('Perfectly Ordinary Bunny Rabbit','Абсолютно обычный кролик',2,1,{bunny:true,badStuff:[{type:'death'}],desc:'После выбора помощника брось кубик. На 6 это кролик из того фильма: базовый уровень 15, помощник уже не может отказаться. Непотребство: смерть.'});
add('Filthy Rich','Бессовестно богатый','enhancer',{deck:'doors',delta:0,treasureDelta:0,filthyRich:true,desc:'Сыграй на монстра. Если получена его добыча, каждое сокровище можно один раз сбросить после просмотра и взять замену.'});
// Correct earlier Russian-name mappings using the English card images.
monster('Resident Weevil','Обнаглый пшиц',2,1,{bonusesOnly:false,againstClassless:3,badStuff:[{type:'discardHand',count:1}],desc:'+3 против бойцов без класса. Непотребство: сбрось одну карту из руки на выбор.'});
monster('Rapier Twit','Задира с рапирой',3,1,{againstClassless:0,doubleEnhancers:true,badStuff:[{type:'loseGear',slots:['body']}],desc:'Все числовые усилители этого монстра действуют вдвое сильнее. Непотребство: потеряй броню.'});
export const CLERIC_FINAL=rows;
