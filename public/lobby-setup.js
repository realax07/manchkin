import {CARDS, DEFAULT_SETS, SETS} from './engine.js';
import {CARD_ART} from './card-art-data.js';

const cardIcon = file => `assets/cards/${file}.svg`;
const collectionSymbol = cardIcon('quoting--card-play');
const deckSymbols = {
 base: cardIcon('lorc--crossed-swords'),
 axe: cardIcon('lorc--battle-axe'),
 cleric: cardIcon('lorc--holy-symbol'),
 'munchkin-6-demented-dungeons': cardIcon('delapouite--dungeon-gate'),
 'munchkin-rats': cardIcon('delapouite--rat'),
 'munchkin-squids': cardIcon('lorc--octopus')
};
const presets = [
 {
  name: 'Только классика', symbol: deckSymbols.base, color: 'orange', sets: ['base'],
  description: 'Классический набор'
 },
 {
  name: 'База и дополнения', symbol: collectionSymbol, color: 'purple', sets: DEFAULT_SETS,
  description: 'Классический, Дикий топор и Клирические ошибки'
 },
 {
  name: 'Подземелья и гробницы', symbol: deckSymbols['munchkin-6-demented-dungeons'], color: 'green',
  sets: ['base', 'munchkin-6-demented-dungeons', 'munchkin-6.5-terrible-tombs'],
  description: 'Классический, Безбашенные подземелья и Ужасные гробницы'
 }
];
const botNames = ['', 'Борис Беспощадный', 'Лутослава', 'Сэр Подстава', 'Грибной маг'];
const modes = [['bots', 'Против ботов'], ['hotseat', 'За одним экраном']];
const pageSize = 8;
const normalize = text => text.toLowerCase().replaceAll('ё', 'е').trim();
const catalog = SETS.map(set => {
 const cards = CARDS.filter(card => card.set === set.id);
 const search = normalize([set.name, set.sub, ...cards.flatMap(card => [card.name, card.en])].join(' '));
 const representative = cards.find(card => CARD_ART[card.id]);
 const symbol = deckSymbols[set.id] ?? CARD_ART[representative?.id]?.file ?? collectionSymbol;
 return {...set, symbol, search, cardCount: cards.length};
});

function deckIcon({symbol, color}) {
 return `<span class="set-icon deck-icon ${color}" style="--deck-symbol: url('${symbol}')" aria-hidden="true"></span>`;
}

export function createLobbySetup({colors, escape, plural}) {
 const seats = colors.map((color, i) => ({color, name: null, sex: i % 2 ? 'female' : 'male', bot: null}));
 let count = 3;
 let mode = 'bots';
 let selected = new Set(DEFAULT_SETS);

 const isBot = i => seats[i].bot ?? (mode === 'bots' && i > 0);
 const fallbackName = i => i === 0 ? 'Искатель приключений' : `Игрок ${i + 1}`;
 const name = i => seats[i].name ?? ((isBot(i) && botNames[i]) || fallbackName(i));
 const quantity = (n, words) => `${n} ${plural(n, words)}`;
 const cardsQuantity = n => quantity(n, ['карта', 'карты', 'карт']);
 const setsQuantity = n => quantity(n, ['набор', 'набора', 'наборов']);
 const totalCards = list => list.reduce((total, set) => total + set.cardCount, 0);
 const uniqueCardsQuantity = list => quantity(totalCards(list), ['разная карта', 'разные карты', 'разных карт']);
 const selectedSets = () => [...selected];
 const selectionSummary = list => `${setsQuantity(list.length)} · ${uniqueCardsQuantity(list)}`;

 function mount(panel, {onStart, onResume, onNetwork, hasSave}) {
  panel.innerHTML = `
   <div class="setup-heading">
    <span class="section-kicker">НОВАЯ ПАРТИЯ</span>
    <button type="button" class="outline" id="online-lobbies">Сетевые лобби <span aria-hidden="true">↗</span></button>
   </div>
   <h2 id="setup-title">Собери свою шайку</h2>
   <p class="muted">На старте каждому — 4 двери и 4 сокровища. «Клад!» и «Божественное вмешательство» срабатывают сразу.</p>
   <section aria-labelledby="setup-players">
    <h3 class="field-title" id="setup-players">Участники <span id="count-label" aria-live="polite"></span></h3>
    <div class="count-select" role="group" aria-label="Количество мест">
     ${seats.map((_, i) => `<button type="button" data-count="${i + 1}" aria-label="${quantity(i + 1, ['место', 'места', 'мест'])}">${i + 1}</button>`).join('')}
    </div>
    <div class="segmented" role="group" aria-label="Режим игры">
     ${modes.map(([value, label]) => `<button type="button" data-mode="${value}">${label}</button>`).join('')}
    </div>
    <div class="setup-seats"></div>
   </section>
   <section class="setup-decks" aria-labelledby="setup-decks-title">
    <h3 class="field-title" id="setup-decks-title">Колода <span id="selected-count"></span></h3>
    <div class="deck-presets" role="group" aria-label="Быстрые подборки">
     ${presets.map((preset, index) => `<button type="button" class="set deck-preset" data-preset="${index}" title="${escape(preset.description)}" aria-description="${escape(preset.description)}">
      ${deckIcon(preset)}
      <span><strong>${preset.name}</strong><small>${cardsQuantity(totalCards(catalog.filter(set => preset.sets.includes(set.id))))}</small></span>
     </button>`).join('')}
    </div>
    <ul class="setup-deck-list" aria-label="Выбранные наборы"></ul>
    <div class="setup-deck-actions">
     <p class="deck-note" id="deck-note" aria-live="polite"></p>
     <button type="button" class="outline" id="open-deck-catalog" aria-haspopup="dialog" aria-controls="deck-catalog">Открыть каталог <span aria-hidden="true">↗</span></button>
    </div>
   </section>
   <div class="setup-footer">
    <button type="button" class="primary start" id="start">Вышибить первую дверь <span aria-hidden="true">↗</span></button>
    <p class="setup-note"></p>
    ${hasSave ? '<button type="button" id="resume" class="text-btn">↶ Продолжить сохранённую партию</button>' : ''}
   </div>
   <dialog class="modal deck-catalog" id="deck-catalog" aria-labelledby="deck-catalog-title">
    <div class="deck-catalog-heading">
     <h2 id="deck-catalog-title">Каталог наборов</h2>
     <button type="button" class="outline" data-close-catalog aria-label="Закрыть каталог">×</button>
    </div>
    <div class="deck-catalog-search">
     <input id="set-search" type="search" placeholder="Набор или карта…" aria-label="Поиск наборов и карт" autofocus>
     <button type="button" class="outline" id="picked-sets" aria-pressed="false">Выбранные</button>
    </div>
    <div class="deck-catalog-tools">
     <button type="button" class="text-btn" id="all-sets">Выбрать все</button>
     <button type="button" class="text-btn" id="default-sets">Только исходные 3</button>
    </div>
    <div class="deck-catalog-results"></div>
    <div class="deck-catalog-pages">
     <button type="button" class="outline" id="sets-prev" aria-label="Предыдущая страница">← Назад</button>
     <span aria-live="polite"></span>
     <button type="button" class="outline" id="sets-next" aria-label="Следующая страница">Дальше →</button>
    </div>
    <div class="deck-catalog-footer">
     <p class="deck-note" aria-live="polite"></p>
     <button type="button" class="primary" data-close-catalog>Готово</button>
    </div>
   </dialog>`;

  const find = selector => panel.querySelector(selector);
  const roster = find('.setup-seats');
  const countButtons = panel.querySelectorAll('[data-count]');
  const modeButtons = panel.querySelectorAll('[data-mode]');
  const presetButtons = panel.querySelectorAll('[data-preset]');
  const dialog = find('#deck-catalog');
  const search = find('#set-search');
  const pickedButton = find('#picked-sets');
  const results = find('.deck-catalog-results');
  const pages = find('.deck-catalog-pages');
  const previous = find('#sets-prev');
  const next = find('#sets-next');
  let page = 0;
  let pickedOnly = false;

  function syncRosterSummary() {
   const bots = seats.slice(0, count).filter((_, i) => isBot(i)).length;
   const humans = count - bots;
   const summary = [];
   if (humans) summary.push(quantity(humans, ['игрок', 'игрока', 'игроков']));
   if (bots) summary.push(quantity(bots, ['бот', 'бота', 'ботов']));
   find('#count-label').textContent = summary.join(' · ');
   find('.setup-note').textContent = humans > 1 ? 'Передавайте устройство после каждого хода.'
    : bots ? 'Боты получают случайные профили.' : 'Тренировка в одиночку.';
  }

  function syncRoster() {
   while (roster.children.length > count) roster.lastElementChild.remove();
   for (let i = roster.children.length; i < count; i++) {
    const seat = seats[i];
    roster.insertAdjacentHTML('beforeend', `
     <div class="setup-seat" data-seat="${i}" style="--seat-color:${seat.color};--seat-delay:${i * 35}ms">
      <span class="setup-seat-number" aria-hidden="true">${i + 1}</span>
      <input type="text" id="name-${i}" maxlength="22" aria-label="Имя игрока ${i + 1}">
      <select data-controller="${i}" aria-label="Управление игроком ${i + 1}">
       <option value="human">Игрок</option><option value="bot">Бот</option>
      </select>
      <select id="sex-${i}" aria-label="Пол персонажа ${i + 1}">
       <option value="male">Мужчина</option><option value="female">Женщина</option>
      </select>
     </div>`);
   }
   [...roster.children].forEach((row, i) => {
    const input = row.querySelector('input');
    if (input.value !== name(i)) input.value = name(i);
    row.querySelector('[data-controller]').value = isBot(i) ? 'bot' : 'human';
    row.querySelector(`#sex-${i}`).value = seats[i].sex;
    row.classList.toggle('setup-seat-bot', isBot(i));
   });
   for (const button of [...countButtons, ...modeButtons]) {
    const active = button.dataset.count ? +button.dataset.count === count : button.dataset.mode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active);
   }
   syncRosterSummary();
  }

  function syncDeck() {
   const included = catalog.filter(set => selected.has(set.id));
   presetButtons.forEach((button, i) => {
    const recipe = presets[i].sets;
    const active = recipe.length === selected.size && recipe.every(id => selected.has(id));
    button.classList.toggle('selected', active);
    button.setAttribute('aria-pressed', active);
   });
   find('#selected-count').textContent = setsQuantity(included.length);
   find('#deck-note').textContent = uniqueCardsQuantity(included);
   find('.deck-catalog-footer .deck-note').textContent = selectionSummary(included);
   find('.setup-deck-list').innerHTML = included.slice(0, 4).map(set =>
    `<li>${deckIcon(set)}${escape(set.name)}</li>`).join('')
    + (included.length > 4 ? `<li>Ещё ${included.length - 4}</li>` : '');
  }

  function renderCatalog() {
   const query = normalize(search.value);
   const matching = catalog.filter(set => (!pickedOnly || selected.has(set.id)) && set.search.includes(query));
   const pageCount = Math.ceil(matching.length / pageSize);
   page = Math.min(page, Math.max(0, pageCount - 1));
   results.innerHTML = matching.slice(page * pageSize, (page + 1) * pageSize).map(set => {
    const owned = selected.has(set.id);
    const base = set.id === 'base';
    return `<button type="button" class="set ${owned ? 'selected' : ''}" data-set="${set.id}" aria-pressed="${owned}" ${base ? 'disabled' : ''}>
     ${deckIcon(set)}
     <span><strong>${escape(set.name)}</strong><small>${cardsQuantity(set.cardCount)}${base ? ' · основа колоды' : ''}</small></span>
     <span class="check" aria-hidden="true">${base ? '⌑' : owned ? '✓' : '+'}</span>
    </button>`;
   }).join('') || '<p class="muted" role="status">По этому запросу наборов нет.</p>';
   pages.hidden = pageCount <= 1;
   previous.disabled = page === 0;
   next.disabled = page + 1 >= pageCount;
   pages.querySelector('span').textContent = `Страница ${page + 1} из ${pageCount}`;
  }

  roster.addEventListener('input', event => {
   if (event.target.matches('input')) seats[event.target.closest('[data-seat]').dataset.seat].name = event.target.value;
  });
  roster.addEventListener('change', event => {
   if (!event.target.matches('select')) return;
   const i = +event.target.closest('[data-seat]').dataset.seat;
   if (event.target.matches('[data-controller]')) {
    seats[i].bot = event.target.value === 'bot';
    syncRoster();
   } else {
    seats[i].sex = event.target.value;
   }
  });
  countButtons.forEach(button => button.onclick = () => {
   const nextCount = +button.dataset.count;
   if (count === nextCount) return;
   count = nextCount;
   syncRoster();
  });
  modeButtons.forEach(button => button.onclick = () => {
   if (mode === button.dataset.mode) return;
   mode = button.dataset.mode;
   seats.forEach(seat => seat.bot = null);
   syncRoster();
  });
  presetButtons.forEach((button, i) => button.onclick = () => {
   selected = new Set(presets[i].sets);
   syncDeck();
  });

  find('#open-deck-catalog').onclick = () => {
   renderCatalog();
   dialog.showModal();
  };
  dialog.querySelectorAll('[data-close-catalog]').forEach(button => button.onclick = () => dialog.close());
  let pressedBackdrop = false;
  dialog.addEventListener('pointerdown', event => { pressedBackdrop = event.target === dialog; });
  dialog.addEventListener('click', event => {
   if (pressedBackdrop && event.target === dialog) dialog.close();
   pressedBackdrop = false;
  });
  search.oninput = () => {
   page = 0;
   renderCatalog();
  };
  pickedButton.onclick = () => {
   pickedOnly = !pickedOnly;
   pickedButton.setAttribute('aria-pressed', pickedOnly);
   page = 0;
   renderCatalog();
  };
  for (const [button, shift] of [[previous, -1], [next, 1]]) {
   button.onclick = () => {
    page += shift;
    renderCatalog();
    if (button.disabled) (shift < 0 ? next : previous).focus();
   };
  }
  for (const [id, sets] of [['#all-sets', SETS.map(set => set.id)], ['#default-sets', DEFAULT_SETS]]) {
   find(id).onclick = () => {
    selected = new Set(sets);
    syncDeck();
    renderCatalog();
   };
  }
  results.onclick = event => {
   const button = event.target.closest('[data-set]:enabled');
   if (!button) return;
   const id = button.dataset.set;
   if (selected.has(id)) selected.delete(id);
   else selected.add(id);
   syncDeck();
   if (pickedOnly && !selected.has(id)) {
    const index = [...results.children].indexOf(button);
    renderCatalog();
    const fallback = results.querySelectorAll('button:enabled');
    (fallback[index - 1] || fallback[0] || pickedButton).focus({preventScroll: true});
   } else {
    const owned = selected.has(id);
    button.classList.toggle('selected', owned);
    button.setAttribute('aria-pressed', owned);
    button.querySelector('.check').textContent = owned ? '✓' : '+';
   }
  };

  find('#online-lobbies').onclick = onNetwork;
  if (hasSave) find('#resume').onclick = onResume;
  find('#start').onclick = () => {
   const players = seats.slice(0, count).map((seat, i) => ({
    name: name(i).trim() || `Игрок ${i + 1}`, sex: seat.sex, bot: isBot(i)
   }));
   onStart({players, sets: selectedSets(), mode});
  };
  syncRoster();
  syncDeck();
 }

 return {mount, selectedSets};
}
