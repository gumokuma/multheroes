import { heroes } from './data.js';
import { read, write } from './storage.js';

const byId = id => document.getElementById(id);
const heroById = new Map(heroes.map(hero => [hero.id, hero]));
const query = new URLSearchParams(location.search);
const saved = read('favorites', []);
const favorites = new Set(Array.isArray(saved) ? saved.filter(id => heroById.has(id)) : []);

function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function link(text, href, className) {
  const element = node('a', className, text);
  element.href = href;
  return element;
}

function picture(hero, className) {
  const image = node('img', className);
  image.src = 'assets/' + hero.image;
  image.alt = hero.name;
  image.width = 480;
  image.height = 300;
  return image;
}

function card(hero) {
  const article = node('article', 'card');
  const image = picture(hero, 'card__image');
  image.loading = 'lazy';
  const body = node('div', 'card__body');
  const heading = node('h2', 'card__heading');
  heading.append(link(hero.name, 'hero.html?id=' + hero.id));
  body.append(heading, node('p', 'card__film', hero.film), node('p', 'card__description', hero.intro));
  article.append(image, body);
  return article;
}

const theme = byId('theme');
function syncTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  theme.setAttribute('aria-pressed', String(dark));
}
theme.addEventListener('click', () => {
  const mode = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = mode;
  write('theme', mode);
  syncTheme();
});
syncTheme();

if (byId('featured')) {
  byId('featured').append(...['wolf', 'hare', 'winnie'].map(id => card(heroById.get(id))));
}

if (byId('catalog')) {
  const form = byId('filters');
  const search = byId('search');
  const film = byId('film-filter');
  search.value = query.get('q') || '';
  if ([...film.options].some(option => option.value === query.get('film'))) film.value = query.get('film');
  const normalize = value => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
  function renderCatalog() {
    const term = normalize(search.value);
    const matches = heroes.filter(hero =>
      (!film.value || hero.filmId === film.value) &&
      normalize([hero.name, hero.film, hero.intro, hero.detail].join(' ')).includes(term)
    );
    byId('catalog').replaceChildren(...matches.map(card));
    byId('result-count').textContent = 'Найдено героев: ' + matches.length;
    byId('catalog-empty').hidden = matches.length > 0;
  }
  form.addEventListener('input', renderCatalog);
  form.addEventListener('submit', event => { event.preventDefault(); renderCatalog(); });
  form.addEventListener('reset', event => {
    event.preventDefault();
    search.value = '';
    film.value = '';
    renderCatalog();
  });
  renderCatalog();
}

if (byId('hero-detail')) {
  const detail = byId('hero-detail');
  const hero = heroById.get(query.get('id'));
  if (!hero) {
    detail.replaceChildren(node('h1', '', 'Персонаж не найден'), link('К каталогу', 'catalog.html', 'button'));
  } else {
    document.title = hero.name + ' — МультГерои';
    const content = node('div', 'hero-detail__copy');
    const button = node('button', 'button', 'В избранное');
    const status = node('p', 'status');
    status.setAttribute('role', 'status');
    function syncFavorite() {
      button.textContent = favorites.has(hero.id) ? 'Убрать из избранного' : 'В избранное';
    }
    button.addEventListener('click', () => {
      const adding = !favorites.has(hero.id);
      if (adding) favorites.add(hero.id);
      else favorites.delete(hero.id);
      if (!write('favorites', [...favorites])) {
        if (adding) favorites.delete(hero.id);
        else favorites.add(hero.id);
        status.textContent = 'Браузер заблокировал сохранение избранного.';
        return;
      }
      syncFavorite();
      status.textContent = adding ? 'Герой добавлен в избранное.' : 'Герой удалён из избранного.';
    });
    syncFavorite();
    content.append(
      link('Все персонажи', 'catalog.html'),
      node('h1', '', hero.name),
      link(hero.film, 'catalog.html?film=' + hero.filmId),
      node('p', 'lead', hero.intro),
      node('p', '', hero.detail),
      button, status
    );
    detail.className = 'hero-detail';
    detail.replaceChildren(picture(hero, 'hero-detail__image'), content);
  }
}

if (byId('films')) {
  const films = new Map();
  for (const hero of heroes) {
    if (!films.has(hero.filmId)) films.set(hero.filmId, []);
    films.get(hero.filmId).push(hero);
  }
  for (const [id, group] of films) {
    const item = node('article', 'film');
    const body = node('div', 'film__body');
    const heading = node('h2', 'film__heading');
    heading.append(link(group[0].film, 'catalog.html?film=' + id));
    body.append(heading, node('p', '', group.map(hero => hero.name).join(', ')));
    item.append(picture(group[0], 'film__image'), body);
    byId('films').append(item);
  }
}

if (byId('favorites')) {
  function renderFavorites() {
    const results = [...favorites].map(id => {
      const article = card(heroById.get(id));
      const remove = node('button', 'button button--muted', 'Удалить');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Удалить из избранного: ' + heroById.get(id).name);
      remove.addEventListener('click', () => {
        const remaining = [...favorites].filter(value => value !== id);
        if (!write('favorites', remaining)) {
          byId('favorite-status').textContent = 'Не удалось сохранить изменение.';
          return;
        }
        favorites.delete(id);
        renderFavorites();
        (byId('favorites').querySelector('button') || byId('favorites-empty').querySelector('a')).focus();
      });
      article.querySelector('.card__body').append(remove);
      return article;
    });
    byId('favorites').replaceChildren(...results);
    byId('favorites-empty').hidden = results.length > 0;
    byId('favorite-status').textContent = 'Сохранено героев: ' + results.length;
  }
  renderFavorites();
}

if (byId('feedback')) {
  const form = byId('feedback');
  function showFeedback() {
    const note = read('feedback', null);
    const valid = note && typeof note.topic === 'string' && typeof note.message === 'string';
    byId('saved-feedback').hidden = !valid;
    byId('saved-topic').textContent = valid ? note.topic : '';
    byId('saved-message').textContent = valid ? note.message : '';
  }
  for (const field of [form.elements.name, form.elements.message]) {
    field.addEventListener('input', () => field.setCustomValidity(''));
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(form);
    const name = values.get('name').trim();
    const message = values.get('message').trim();
    form.elements.name.setCustomValidity(name.length >= 2 ? '' : 'Введите имя из двух или более символов.');
    form.elements.message.setCustomValidity(message.length >= 10 ? '' : 'Введите не менее десяти символов.');
    if (!form.reportValidity()) return;
    if (!write('feedback', { topic: values.get('topic'), message })) {
      byId('feedback-status').textContent = 'Браузер заблокировал сохранение сообщения.';
      return;
    }
    form.reset();
    showFeedback();
    byId('feedback-status').textContent = 'Сообщение сохранено в этом браузере.';
  });
  byId('clear-feedback').addEventListener('click', () => {
    if (write('feedback', null)) {
      showFeedback();
      form.elements.topic.focus();
      byId('feedback-status').textContent = 'Сообщение удалено.';
    }
  });
  showFeedback();
}
