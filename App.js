// ============================================================
//  SPENDLY v3.0 — React Native (Expo)
//  Мягкий светлый стиль · линейные иконки · цели накопления · больше графиков
//  Счета (карты и цели) · Категории · Операции · Статистика · Больше
// ============================================================
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Dimensions, Platform, StatusBar,
  Modal, Alert, ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

// ── Ключи хранилища (те же, что в версии 2 — данные сохраняются) ──
const SK_EXP      = 'spendly2:expenses';
const SK_INC      = 'spendly2:income';
const SK_BUDGET   = 'spendly2:budget';
const SK_CURRENCY = 'spendly2:currency';
const SK_CARDS    = 'spendly2:cards';
const SK_CATS     = 'spendly2:cats';
const SK_HIDE     = 'spendly2:hide';
const SK_GOALS    = 'spendly2:goals';

const { width: SW } = Dimensions.get('window');
const TOP_PAD = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 52;

// ── Валюты ────────────────────────────────────────────────
const CURRENCIES = {
  RUB: { label: 'Российский рубль',    symbol: '₽',   flag: '🇷🇺' },
  USD: { label: 'Доллар США',          symbol: '$',   flag: '🇺🇸' },
  TJS: { label: 'Таджикский сомони',   symbol: 'смн', flag: '🇹🇯' },
  EUR: { label: 'Евро',                symbol: '€',   flag: '🇪🇺' },
  KZT: { label: 'Казахстанский тенге', symbol: '₸',   flag: '🇰🇿' },
  UZS: { label: 'Узбекский сум',       symbol: 'сум', flag: '🇺🇿' },
};

// ── Категории ──────────────────────────────────────────────
const EXPENSE_CATS = [
  { key: 'food',          label: 'Еда',         emoji: '🛒', color: '#6C5CE7', icon: 'cart-outline' },
  { key: 'cafe',          label: 'Кафе',        emoji: '🍽️', color: '#D6409F', icon: 'restaurant-outline' },
  { key: 'entertainment', label: 'Развлечения', emoji: '🎬', color: '#3D5AFE', icon: 'film-outline' },
  { key: 'transport',     label: 'Транспорт',   emoji: '🚌', color: '#0984E3', icon: 'bus-outline' },
  { key: 'health',        label: 'Здоровье',    emoji: '💊', color: '#00A884', icon: 'medkit-outline' },
  { key: 'pets',          label: 'Питомцы',     emoji: '🐾', color: '#6BA320', icon: 'paw-outline' },
  { key: 'family',        label: 'Семья',       emoji: '👨‍👩‍👧', color: '#E8512E', icon: 'people-outline' },
  { key: 'clothes',       label: 'Одежда',      emoji: '👕', color: '#F08A00', icon: 'shirt-outline' },
  { key: 'tech',          label: 'Техника',     emoji: '💻', color: '#00A3B8', icon: 'laptop-outline' },
  { key: 'shopping',      label: 'Покупки',     emoji: '🛍️', color: '#A55EEA', icon: 'bag-handle-outline' },
  { key: 'utilities',     label: 'Коммуналка',  emoji: '🏠', color: '#3B82F6', icon: 'home-outline' },
  { key: 'education',     label: 'Образование', emoji: '📚', color: '#E0457B', icon: 'school-outline' },
  { key: 'other',         label: 'Другое',      emoji: '📦', color: '#C98A00', icon: 'cube-outline' },
];
const INCOME_CATS = [
  { key: 'salary',    label: 'Зарплата', emoji: '💼', color: '#12A67A', icon: 'briefcase-outline' },
  { key: 'freelance', label: 'Фриланс',  emoji: '💻', color: '#6BA320', icon: 'laptop-outline' },
  { key: 'gift',      label: 'Подарок',  emoji: '🎁', color: '#E0457B', icon: 'gift-outline' },
  { key: 'transfer',  label: 'Перевод',  emoji: '💸', color: '#3B82F6', icon: 'swap-horizontal-outline' },
  { key: 'other',     label: 'Другое',   emoji: '📦', color: '#C98A00', icon: 'cube-outline' },
];
const NEW_CAT_ICONS = ['cafe-outline','pizza-outline','car-outline','airplane-outline','game-controller-outline','phone-portrait-outline','school-outline','construct-outline','bulb-outline','barbell-outline','sparkles-outline','gift-outline','beer-outline','book-outline','musical-notes-outline','bicycle-outline','heart-outline','cash-outline','receipt-outline','paw-outline','leaf-outline','basket-outline','water-outline','flame-outline'];
const GOAL_ICONS = ['phone-portrait-outline','airplane-outline','laptop-outline','car-outline','home-outline','gift-outline','school-outline','bicycle-outline','game-controller-outline','heart-outline','shirt-outline','trophy-outline'];
const NEW_CAT_COLORS = ['#EE4D6B','#F08A00','#C98A00','#6BA320','#14B38A','#00A3B8','#3D5AFE','#6C5CE7','#D6409F','#E0457B'];
const CARD_COLORS = ['#2B2F77','#1F4F8F','#0F7B6C','#8E2A5B','#333646','#C2410C'];

// ── Цветовые темы: светлая и чёрная (переключаются в «Больше») ──
const THEMES = {
  // Светлая: серо-сиреневый фон, белые карточки с лёгкой тенью
  light: {
    bg: '#F4F5FA', card: '#FFFFFF', card2: '#F0F2F9', border: '#ECEEF6', border2: '#DDE1EE',
    text: '#1B1F3A', muted: '#6B7190', muted2: '#A0A5BF',
    accent: '#5A5CF5', onAccent: '#FFFFFF', red: '#EE4D6B', green: '#14B38A', teal: '#0FA3B1', purple: '#8E5CF0',
    sheet: '#FFFFFF', nav: '#FFFFFF', navPill: '#E8E9FF', navText: '#5A5CF5', segActive: '#FFFFFF', segBg: '#E8EAF4', track: '#E6E8F3',
    statusBar: 'dark-content', shadow: true,
  },
  // Чёрная: почти чистый чёрный фон, графитовые карточки
  dark: {
    bg: '#0B0B0D', card: '#17171B', card2: '#202026', border: '#26262D', border2: '#34343D',
    text: '#F2F2F5', muted: '#8E8E99', muted2: '#5C5C68',
    accent: '#7C7EFF', onAccent: '#FFFFFF', red: '#FF6B85', green: '#2ED8A8', teal: '#4ECDC4', purple: '#B48CFF',
    sheet: '#17171B', nav: '#111114', navPill: '#26264A', navText: '#A0A2FF', segActive: '#2A2A32', segBg: '#17171B', track: '#2A2A32',
    statusBar: 'light-content', shadow: false,
  },
};
const SK_THEME = 'spendly2:theme';
const C = { ...THEMES.light }; // меняется на лету через applyTheme()

// <helpers>
const pad = (n) => String(n).padStart(2, '0');
const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseStr = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayStr = () => toStr(new Date());
const MONTHS     = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const MONTHS_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MONTHS_SH  = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const DOW        = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];

const startOfWeek = (d) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

// Период -> { start, end, label } (даты включительно, строки ГГГГ-ММ-ДД)
function getRange(type, anchorMs) {
  const a = new Date(anchorMs);
  if (type === 'all') return { start: '0000-01-01', end: '9999-12-31', label: 'Всё время' };
  if (type === 'day') {
    const s = toStr(a);
    return { start: s, end: s, label: `${a.getDate()} ${MONTHS_GEN[a.getMonth()]} ${a.getFullYear()}` };
  }
  if (type === 'week') {
    const s = startOfWeek(a);
    const e = new Date(s); e.setDate(s.getDate() + 6);
    const label = s.getMonth() === e.getMonth()
      ? `${pad(s.getDate())} – ${pad(e.getDate())} ${MONTHS_GEN[e.getMonth()]} ${e.getFullYear()}`
      : `${s.getDate()} ${MONTHS_SH[s.getMonth()]} – ${e.getDate()} ${MONTHS_SH[e.getMonth()]} ${e.getFullYear()}`;
    return { start: toStr(s), end: toStr(e), label };
  }
  if (type === 'month') {
    const s = new Date(a.getFullYear(), a.getMonth(), 1);
    const e = new Date(a.getFullYear(), a.getMonth() + 1, 0);
    return { start: toStr(s), end: toStr(e), label: `${MONTHS[a.getMonth()]} ${a.getFullYear()}` };
  }
  return { start: `${a.getFullYear()}-01-01`, end: `${a.getFullYear()}-12-31`, label: String(a.getFullYear()) };
}

function shiftAnchor(type, anchorMs, dir) {
  const a = new Date(anchorMs);
  if (type === 'day')   return new Date(a.getFullYear(), a.getMonth(), a.getDate() + dir).getTime();
  if (type === 'week')  return new Date(a.getFullYear(), a.getMonth(), a.getDate() + 7 * dir).getTime();
  if (type === 'month') return new Date(a.getFullYear(), a.getMonth() + dir, 1).getTime();
  if (type === 'year')  return new Date(a.getFullYear() + dir, 0, 1).getTime();
  return anchorMs;
}

const inRange = (s, r) => s >= r.start && s <= r.end;
const sumOf = (list) => list.reduce((t, x) => t + x.amount, 0);

const fmtNum = (n) => (Math.round(Math.abs(n) * 100) / 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
const fmt = (n, curr = 'RUB') => `${fmtNum(n)} ${(CURRENCIES[curr] || CURRENCIES.RUB).symbol}`;
const fmtDateLong = (s) => { const d = parseStr(s); return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`; };
const fmtDayHeader = (s) => {
  if (s === todayStr()) return 'Сегодня';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (s === toStr(y)) return 'Вчера';
  const d = parseStr(s);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
};
const shiftDay = (s, n) => { const d = parseStr(s); d.setDate(d.getDate() + n); return toStr(d); };

const typeKey = (type) => (type === 'income' ? 'source' : 'category');
const getCats = (type, custom) => [...(type === 'income' ? INCOME_CATS : EXPENSE_CATS), ...((custom && custom[type]) || [])];
const catInfo = (type, key, custom) =>
  getCats(type, custom).find((c) => c.key === key) || { key: 'other', label: 'Другое', emoji: '📦', color: '#888' };
// </helpers>

// ── Общие стили ────────────────────────────────────────────
const SHADOW = { shadowColor: '#2A2F6B', shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 };
let S = {};
let styles = {};
const buildS = () => StyleSheet.create({
  screen:  { flex: 1, backgroundColor: C.bg },
  scroll:  { flex: 1 },
  content: { padding: 16, paddingBottom: 120 },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 22, padding: 16, marginBottom: 12, ...(C.shadow ? SHADOW : null) },
  label: { color: C.muted, fontSize: 13, marginBottom: 6 },
  bigNum: { color: C.text, fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  sb:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  input: { backgroundColor: C.card2, borderWidth: 1, borderColor: C.border2, borderRadius: 12, color: C.text, padding: 14, fontSize: 15, marginBottom: 10 },
  btnY:  { backgroundColor: C.accent, borderRadius: 16, padding: 15, alignItems: 'center', marginBottom: 8 },
  btnYT: { color: C.onAccent, fontSize: 15, fontWeight: '700' },
  btnG:  { backgroundColor: C.green, borderRadius: 14, padding: 15, alignItems: 'center', marginBottom: 8 },
  btnO:  { borderWidth: 1, borderColor: C.border2, borderRadius: 14, padding: 15, alignItems: 'center', marginBottom: 8 },
  btnOT: { color: C.muted, fontSize: 15 },
  chip:  { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1 },
  chipA: { backgroundColor: C.accent, borderColor: C.accent },
  chipI: { backgroundColor: C.card2, borderColor: C.border2 },
  chipTA: { color: C.onAccent, fontSize: 12, fontWeight: '700' },
  chipTI: { color: C.muted, fontSize: 12, fontWeight: '600' },
  secLabel: { color: C.muted, fontSize: 14, fontWeight: '700', marginBottom: 10, marginTop: 8 },
  overlay: { flex: 1, backgroundColor: C.shadow ? '#1B1F3A66' : '#000000AA' },
  sheet: { backgroundColor: C.sheet, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 26, maxHeight: '92%' },
  sheetTitle: { color: C.text, fontSize: 18, fontWeight: '700', marginBottom: 14, textAlign: 'center' },
  screenTitle: { fontSize: 26, fontWeight: '800', color: C.text, paddingHorizontal: 18, paddingTop: TOP_PAD, paddingBottom: 12 },
});

// ── Значок категории: цветной кружок + линейная иконка ──────
function CatIcon({ cat, size = 44 }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: cat.color + '22', alignItems: 'center', justifyContent: 'center' }}>
      {cat.icon
        ? <Ionicons name={cat.icon} size={Math.round(size * 0.52)} color={cat.color} />
        : <Text style={{ fontSize: Math.round(size * 0.5) }}>{cat.emoji || '•'}</Text>}
    </View>
  );
}

// ── Заголовок карточки с иконкой ────────────────────────────
function Head({ icon, color = C.accent, textColor = C.text, children }) {
  return (
    <View style={[S.row, { marginBottom: 4 }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={{ fontWeight: '700', fontSize: 17, color: textColor, marginLeft: 8 }}>{children}</Text>
    </View>
  );
}

// ── Столбики (для графиков) ─────────────────────────────────
function MiniBars({ bars, color, height = 90 }) {
  const max = Math.max(1, ...bars.map((b) => b.v));
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height }}>
        {bars.map((b, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <View style={{ width: '62%', height: b.v > 0 ? Math.max(5, (b.v / max) * (height - 4)) : 3, backgroundColor: b.v > 0 ? (b.hi ? color : color + '55') : C.border2, borderRadius: 6 }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 6 }}>
        {bars.map((b, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', color: b.hi ? C.text : C.muted2, fontSize: 11, fontWeight: b.hi ? '700' : '400' }}>{b.label}</Text>
        ))}
      </View>
    </View>
  );
}

// ── Полоска прогресса ──────────────────────────────────────
function ProgressBar({ value, max, color = C.accent }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <View style={{ height: 6, backgroundColor: C.track, borderRadius: 3, overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${pct}%`, backgroundColor: color, borderRadius: 3 }} />
    </View>
  );
}

// ── Выбор из списка (валюта) ───────────────────────────────
function PickerModal({ visible, onClose, options, value, onChange, title }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onClose} />
      <View style={S.sheet}>
        <Text style={S.sheetTitle}>{title}</Text>
        <ScrollView>
          {Object.entries(options).map(([k, v]) => (
            <TouchableOpacity key={k} style={[styles.mOpt, value === k && styles.mOptA]}
              onPress={() => { onChange(k); onClose(); }}>
              <Text style={{ fontSize: 22 }}>{v.flag || v.emoji || '•'}</Text>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: C.text, fontWeight: '600', fontSize: 15 }}>{v.label}</Text>
                {v.symbol ? <Text style={{ color: C.muted, fontSize: 12 }}>{k} · {v.symbol}</Text> : null}
              </View>
              {value === k && <View style={styles.check}><Ionicons name="checkmark" size={15} color={C.onAccent} /></View>}
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity style={S.btnO} onPress={onClose}><Text style={S.btnOT}>Закрыть</Text></TouchableOpacity>
      </View>
    </Modal>
  );
}

// ── Переключатель периода: ‹ 07 – 13 декабря 2026 ▾ › ──────
const PERIODS = [['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц'], ['year', 'Год'], ['all', 'Всё время']];

function PeriodBar({ period, setPeriod }) {
  const [open, setOpen] = useState(false);
  const r = getRange(period.type, period.anchor);
  const shift = (d) => setPeriod({ ...period, anchor: shiftAnchor(period.type, period.anchor, d) });
  const off = period.type === 'all';
  return (
    <View style={[S.sb, { marginBottom: 14 }]}>
      <TouchableOpacity style={[styles.arrow, off && { opacity: 0.25 }]} disabled={off} onPress={() => shift(-1)}>
        <Ionicons name="chevron-back" size={20} color={C.text} />
      </TouchableOpacity>
      <TouchableOpacity style={S.row} onPress={() => setOpen(true)}>
        <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{r.label}</Text>
        <Ionicons name="chevron-down" size={16} color={C.text} style={{ marginLeft: 4 }} />
      </TouchableOpacity>
      <TouchableOpacity style={[styles.arrow, off && { opacity: 0.25 }]} disabled={off} onPress={() => shift(1)}>
        <Ionicons name="chevron-forward" size={20} color={C.text} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={[S.overlay, { justifyContent: 'center', padding: 30 }]} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={{ backgroundColor: C.sheet, borderRadius: 20, padding: 10 }}>
            <Text style={[S.sheetTitle, { marginTop: 8 }]}>За какой период смотрим?</Text>
            {PERIODS.map(([k, l]) => (
              <TouchableOpacity key={k} style={[styles.mOpt, period.type === k && styles.mOptA]}
                onPress={() => { setPeriod({ type: k, anchor: Date.now() }); setOpen(false); }}>
                <Text style={{ color: C.text, fontSize: 16, fontWeight: '600', flex: 1 }}>{l}</Text>
                {period.type === k && <View style={styles.check}><Ionicons name="checkmark" size={15} color={C.onAccent} /></View>}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ── Переключатель Расходы / Доходы с суммами ───────────────
function KindSwitch({ kind, setKind, totalE, totalI, currency }) {
  return (
    <View style={styles.segment}>
      <TouchableOpacity style={[styles.segBtn, kind === 'expense' && styles.segBtnA]} onPress={() => setKind('expense')}>
        <Text style={{ color: kind === 'expense' ? C.text : C.muted, fontSize: 15, fontWeight: '600' }}>Расходы</Text>
        <Text style={{ color: C.red, fontSize: 22, fontWeight: '800', marginTop: 4 }}>{fmt(totalE, currency)}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.segBtn, kind === 'income' && styles.segBtnA]} onPress={() => setKind('income')}>
        <Text style={{ color: kind === 'income' ? C.text : C.muted, fontSize: 15, fontWeight: '600' }}>Доходы</Text>
        <Text style={{ color: C.green, fontSize: 22, fontWeight: '800', marginTop: 4 }}>{fmt(totalI, currency)}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Строка операции ────────────────────────────────────────
function TxRow({ item, type, currency, custom, cards, onDelete }) {
  const isIncome = type === 'income';
  const cat = catInfo(type, item[typeKey(type)], custom);
  const card = item.cardId ? cards.find((c) => c.id === item.cardId) : null;
  const confirmDelete = () => Alert.alert(
    'Стереть запись?',
    isIncome ? 'Доход исчезнет, будто его и не было.' : 'Трата исчезнет, будто её и не было. Если платил картой — деньги вернутся на карту.',
    [{ text: 'Оставить', style: 'cancel' }, { text: 'Стереть', style: 'destructive', onPress: () => onDelete(item.id) }],
  );
  return (
    <View style={[S.card, { padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center' }]}>
      <CatIcon cat={cat} size={44} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ color: C.text, fontWeight: '600', fontSize: 14 }} numberOfLines={1}>{item.comment || cat.label}</Text>
        <Text style={{ color: C.muted, fontSize: 11, marginTop: 2 }} numberOfLines={1}>
          {cat.label}{card ? ` · ${card.name}` : ''}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: isIncome ? C.green : C.red, fontWeight: '700', fontSize: 15 }}>
          {isIncome ? '+' : '−'}{fmt(item.amount, currency)}
        </Text>
        <TouchableOpacity onPress={confirmDelete} hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }}>
          <Text style={{ color: C.muted2, fontSize: 11, marginTop: 3 }}>стереть</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ══════════════════════════════════════════════════════════
//  ШТОРКА ДОБАВЛЕНИЯ: сумма + цифровая клавиатура
// ══════════════════════════════════════════════════════════
const NUMPAD = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], [',', '0', '⌫']];

function AddSheet({ sheet, custom, cards, currency, onSave, onClose }) {
  const visible = !!sheet;
  const [type, setType]       = useState('expense');
  const [cat, setCat]         = useState('food');
  const [amount, setAmount]   = useState('');
  const [date, setDate]       = useState(todayStr());
  const [comment, setComment] = useState('');
  const [cardId, setCardId]   = useState('');
  const [typing, setTyping]   = useState(false);

  useEffect(() => {
    if (sheet) {
      setType(sheet.type); setCat(sheet.cat); setAmount(''); setDate(todayStr()); setComment(''); setCardId(''); setTyping(false);
    }
  }, [sheet]);

  const cats = getCats(type, custom);
  const cur = catInfo(type, cat, custom);
  const accent = type === 'income' ? C.green : C.red;

  const switchType = (t) => {
    const list = getCats(t, custom);
    setType(t);
    if (!list.some((c) => c.key === cat)) setCat(list[0].key);
  };

  const press = (k) => {
    if (k === '⌫') { setAmount((a) => a.slice(0, -1)); return; }
    if (k === ',') { setAmount((a) => (a.includes(',') ? a : (a === '' ? '0,' : a + ','))); return; }
    setAmount((a) => {
      if (a.replace(',', '').length >= 10) return a;
      if (a.includes(',') && a.split(',')[1].length >= 2) return a;
      if (a === '0') return k;
      return a + k;
    });
  };

  const num = parseFloat(amount.replace(',', '.')) || 0;

  const save = () => {
    if (!num || num <= 0) { Alert.alert('Пустовато', 'Набери сумму — ноль трата не считается.'); return; }
    if (type === 'expense' && cardId) {
      const card = cards.find((c) => c.id === cardId);
      if (card && num > card.balance) {
        Alert.alert('Не хватает денег', `На карте «${card.name}» всего ${fmt(card.balance, currency)}. Выбери другую или пополни эту.`); return;
      }
    }
    onSave(type, {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      amount: num, [typeKey(type)]: cat, date, comment: comment.trim(), cardId: cardId || null,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onClose} />
      <View style={S.sheet}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Расход / Доход */}
          <View style={[styles.segment, { marginBottom: 14 }]}>
            {[['expense', 'Расход'], ['income', 'Доход']].map(([t, l]) => (
              <TouchableOpacity key={t} style={[styles.segBtn, { paddingVertical: 10 }, type === t && styles.segBtnA]} onPress={() => switchType(t)}>
                <Text style={{ color: type === t ? C.text : C.muted, fontWeight: '700', fontSize: 14 }}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Категории */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginBottom: 14 }}>
            {cats.map((c) => (
              <TouchableOpacity key={c.key} onPress={() => setCat(c.key)}
                style={[styles.catChip, { borderColor: cat === c.key ? c.color : C.border2, backgroundColor: cat === c.key ? c.color + '26' : C.card2 }]}>
                <CatIcon cat={c} size={26} />
                <Text style={{ color: cat === c.key ? C.text : C.muted, fontSize: 12, fontWeight: '600', marginLeft: 6 }}>{c.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Сумма */}
          <View style={{ alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ color: C.muted, fontSize: 13 }}>{cur.label}</Text>
            <Text style={{ color: amount ? accent : C.muted2, fontSize: 44, fontWeight: '800', marginTop: 4 }} numberOfLines={1} adjustsFontSizeToFit>
              {amount || '0'} <Text style={{ fontSize: 22 }}>{(CURRENCIES[currency] || CURRENCIES.RUB).symbol}</Text>
            </Text>
          </View>

          {/* Дата */}
          <View style={[S.sb, { marginBottom: 10 }]}>
            <TouchableOpacity style={styles.arrowSm} onPress={() => setDate(shiftDay(date, -1))}><Ionicons name="chevron-back" size={20} color={C.text} /></TouchableOpacity>
            <TouchableOpacity onPress={() => setDate(todayStr())}>
              <View style={S.row}>
                <Ionicons name="calendar-outline" size={17} color={C.text} />
                <Text style={{ color: C.text, fontWeight: '600', fontSize: 15, marginLeft: 6 }}>{fmtDayHeader(date)}</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.arrowSm} onPress={() => setDate(shiftDay(date, 1))}><Ionicons name="chevron-forward" size={20} color={C.text} /></TouchableOpacity>
          </View>

          {/* Карта */}
          {cards.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginBottom: 10 }}>
              <TouchableOpacity style={[S.chip, cardId === '' ? S.chipA : S.chipI]} onPress={() => setCardId('')}>
                <Text style={cardId === '' ? S.chipTA : S.chipTI}>Без карты</Text>
              </TouchableOpacity>
              {cards.map((c) => (
                <TouchableOpacity key={c.id} style={[S.chip, cardId === c.id ? S.chipA : S.chipI]} onPress={() => setCardId(c.id)}>
                  <Text style={cardId === c.id ? S.chipTA : S.chipTI}>{c.name} · {fmt(c.balance, currency)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Комментарий */}
          <TextInput style={[S.input, { marginBottom: 12 }]} placeholder="На что ушло? (необязательно)"
            placeholderTextColor={C.muted2} value={comment} onChangeText={setComment}
            onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} />

          {/* Цифровая клавиатура */}
          {!typing && NUMPAD.map((row, i) => (
            <View key={i} style={{ flexDirection: 'row', marginBottom: 8 }}>
              {row.map((k) => (
                <TouchableOpacity key={k} style={styles.key} onPress={() => press(k)} onLongPress={() => k === '⌫' && setAmount('')}>
                  {k === '⌫'
                    ? <Ionicons name="backspace-outline" size={24} color={C.text} />
                    : <Text style={{ color: C.text, fontSize: 22, fontWeight: '600' }}>{k}</Text>}
                </TouchableOpacity>
              ))}
            </View>
          ))}

          <TouchableOpacity style={[S.btnY, { backgroundColor: accent, marginTop: 4, marginBottom: 0 }]} onPress={save}>
            <Text style={[S.btnYT, { color: C.onAccent }]}>{type === 'income' ? 'Записать доход' : 'Записать трату'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ── Окно «новая категория» ─────────────────────────────────
function NewCategoryModal({ visible, kind, onClose, onSave }) {
  const [name, setName]   = useState('');
  const [icon, setIcon]   = useState(NEW_CAT_ICONS[0]);
  const [color, setColor] = useState(NEW_CAT_COLORS[0]);
  useEffect(() => { if (visible) { setName(''); setIcon(NEW_CAT_ICONS[0]); setColor(NEW_CAT_COLORS[0]); } }, [visible]);
  const save = () => {
    if (!name.trim()) { Alert.alert('Без названия', 'Придумай название — хоть какое-нибудь.'); return; }
    onSave({ key: 'c_' + Date.now(), label: name.trim(), icon, color });
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onClose} />
      <View style={S.sheet}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={S.sheetTitle}>Новая категория ({kind === 'income' ? 'доходы' : 'траты'})</Text>
          <View style={[S.row, { marginBottom: 6 }]}>
            <CatIcon cat={{ icon, color }} size={48} />
            <TextInput style={[S.input, { flex: 1, marginLeft: 10, marginBottom: 0 }]} placeholder="Название, например «Кофе»" placeholderTextColor={C.muted2} value={name} onChangeText={setName} maxLength={20} />
          </View>
          <Text style={{ color: C.muted, fontSize: 13, marginTop: 10, marginBottom: 8 }}>Значок</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
            {NEW_CAT_ICONS.map((n) => (
              <TouchableOpacity key={n} onPress={() => setIcon(n)}
                style={[styles.emojiBtn, icon === n && { borderColor: color, backgroundColor: color + '22' }]}>
                <Ionicons name={n} size={24} color={icon === n ? color : C.muted} />
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ color: C.muted, fontSize: 13, marginBottom: 8 }}>Цвет</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
            {NEW_CAT_COLORS.map((c) => (
              <TouchableOpacity key={c} onPress={() => setColor(c)}
                style={[styles.colorDot, { backgroundColor: c }, color === c && { borderWidth: 3, borderColor: C.text }]} />
            ))}
          </View>
          <TouchableOpacity style={S.btnY} onPress={save}><Text style={S.btnYT}>Создать</Text></TouchableOpacity>
          <TouchableOpacity style={S.btnO} onPress={onClose}><Text style={S.btnOT}>Отмена</Text></TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════
//  ЭКРАН: КАТЕГОРИИ (главный)
// ══════════════════════════════════════════════════════════
const TILE_W = (SW - 32 - 10) / 2;

function CategoriesScreen({ expenses, income, custom, currency, budget, hide, setHide, period, setPeriod, kind, setKind, onOpenAdd, onAddCategory, onDeleteCategory }) {
  const [showNew, setShowNew] = useState(false);
  const r = getRange(period.type, period.anchor);
  const exps = expenses.filter((e) => inRange(e.date, r));
  const incs = income.filter((i) => inRange(i.date, r));
  const list = kind === 'expense' ? exps : incs;
  const cats = getCats(kind, custom);

  const balance = sumOf(income) - sumOf(expenses);
  const monthPfx = todayStr().slice(0, 7);
  const monthExp = sumOf(expenses.filter((e) => e.date.startsWith(monthPfx)));
  const over = budget > 0 && monthExp > budget;

  const keyOf = (it) => { const k = it[typeKey(kind)]; return cats.some((c) => c.key === k) ? k : 'other'; };
  const totalFor = (key) => sumOf(list.filter((it) => keyOf(it) === key));

  const askDelete = (c) => Alert.alert('Удалить категорию?', `«${c.label}» уйдёт. Старые записи останутся, просто станут «Другим».`, [
    { text: 'Оставить', style: 'cancel' },
    { text: 'Удалить', style: 'destructive', onPress: () => onDeleteCategory(kind, c.key) },
  ]);

  return (
    <ScrollView style={S.scroll} contentContainerStyle={[S.content, { paddingTop: TOP_PAD }]} showsVerticalScrollIndicator={false}>
      {/* Общий баланс */}
      <View style={{ alignItems: 'center', marginBottom: 16 }}>
        <TouchableOpacity style={S.row} onPress={() => setHide(!hide)}>
          <Text style={{ color: C.muted, fontSize: 14 }}>В кошельке  </Text>
          <Ionicons name={hide ? 'eye-off-outline' : 'eye-outline'} size={18} color={C.muted} />
        </TouchableOpacity>
        <Text style={{ color: balance < 0 ? C.red : C.text, fontSize: 32, fontWeight: '800', marginTop: 2 }}>
          {hide ? '•••••' : `${balance < 0 ? '−' : ''}${fmt(balance, currency)}`}
        </Text>
      </View>

      <PeriodBar period={period} setPeriod={setPeriod} />
      <KindSwitch kind={kind} setKind={setKind} totalE={sumOf(exps)} totalI={sumOf(incs)} currency={currency} />

      {budget > 0 && kind === 'expense' && (
        <View style={[S.card, { marginTop: 12, padding: 14 }]}>
          <View style={S.sb}>
            <Text style={{ color: C.muted, fontSize: 12 }}>Лимит на месяц</Text>
            <Text style={{ color: over ? C.red : C.accent, fontWeight: '700', fontSize: 12 }}>{fmt(monthExp, currency)} / {fmt(budget, currency)}</Text>
          </View>
          <View style={{ marginTop: 8 }}><ProgressBar value={monthExp} max={budget} color={over ? C.red : C.accent} /></View>
          {over && <Text style={{ color: C.red, fontSize: 12, marginTop: 6 }}>Лимит пробит. Кошелёк просит пощады.</Text>}
        </View>
      )}

      {/* Сетка категорий */}
      <View style={styles.grid}>
        {cats.map((c) => {
          const t = totalFor(c.key);
          return (
            <TouchableOpacity key={c.key} style={styles.tile} activeOpacity={0.7}
              onPress={() => onOpenAdd(kind, c.key)}
              onLongPress={() => c.key.startsWith('c_') && askDelete(c)}>
              <CatIcon cat={c} size={40} />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={{ color: C.text, fontSize: 14, fontWeight: '600' }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{c.label}</Text>
                <Text style={{ color: t > 0 ? c.color : C.muted, fontSize: 13, fontWeight: '600', marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{fmt(t, currency)}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity style={[styles.tile, styles.tileAdd]} activeOpacity={0.7} onPress={() => setShowNew(true)}>
          <View style={[styles.tileIcon, { backgroundColor: C.card2, borderRadius: 20 }]}><Ionicons name="add" size={24} color={C.muted} /></View>
          <Text style={{ color: C.muted, fontSize: 15, fontWeight: '600', marginLeft: 10 }}>Добавить</Text>
        </TouchableOpacity>
      </View>
      <Text style={{ color: C.muted2, fontSize: 11, textAlign: 'center', marginTop: 6 }}>
        Тапни по плитке — запишем, {kind === 'income' ? 'откуда пришли деньги' : 'куда утекли деньги'}
      </Text>

      <NewCategoryModal visible={showNew} kind={kind} onClose={() => setShowNew(false)}
        onSave={(c) => { onAddCategory(kind, c); setShowNew(false); }} />
    </ScrollView>
  );
}

// ══════════════════════════════════════════════════════════
//  ЭКРАН: ОПЕРАЦИИ (список + календарь)
// ══════════════════════════════════════════════════════════
function OperationsScreen({ expenses, income, cards, custom, currency, period, setPeriod, onDeleteExpense, onDeleteIncome }) {
  const [mode, setMode]     = useState('list');
  const [filter, setFilter] = useState('all');
  const now = new Date();
  const [cal, setCal] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selDay, setSelDay] = useState(todayStr());

  const all = [
    ...expenses.map((e) => ({ ...e, _t: 'expense' })),
    ...income.map((i) => ({ ...i, _t: 'income' })),
  ].sort((a, b) => (b.date === a.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));

  const del = (it) => (it._t === 'income' ? onDeleteIncome(it.id) : onDeleteExpense(it.id));
  const net = (items) => items.reduce((t, x) => t + (x._t === 'income' ? x.amount : -x.amount), 0);

  const renderRows = (items) => items.map((it) => (
    <TxRow key={it._t + it.id} item={it} type={it._t} currency={currency} custom={custom} cards={cards} onDelete={() => del(it)} />
  ));

  // ----- список -----
  const r = getRange(period.type, period.anchor);
  const items = all.filter((x) => inRange(x.date, r) && (filter === 'all' || x._t === filter));
  const groups = items.reduce((acc, x) => { (acc[x.date] = acc[x.date] || []).push(x); return acc; }, {});
  const dates = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  // ----- календарь -----
  const daysInMonth = new Date(cal.y, cal.m + 1, 0).getDate();
  const firstDow = (new Date(cal.y, cal.m, 1).getDay() + 6) % 7;
  const ds = (d) => `${cal.y}-${pad(cal.m + 1)}-${pad(d)}`;
  const monthPfx = `${cal.y}-${pad(cal.m + 1)}`;
  const mExp = sumOf(expenses.filter((e) => e.date.startsWith(monthPfx)));
  const mInc = sumOf(income.filter((i) => i.date.startsWith(monthPfx)));
  const dayItems = all.filter((x) => x.date === selDay);
  const calShift = (d) => setCal(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() }; });

  return (
    <View style={S.screen}>
      <Text style={S.screenTitle}>Операции</Text>
      <ScrollView style={S.scroll} contentContainerStyle={[S.content, { paddingTop: 4 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.segment, { marginBottom: 14 }]}>
          {[['list', 'Список'], ['calendar', 'Календарь']].map(([k, l]) => (
            <TouchableOpacity key={k} style={[styles.segBtn, { paddingVertical: 10 }, mode === k && styles.segBtnA]} onPress={() => setMode(k)}>
              <Text style={{ color: mode === k ? C.text : C.muted, fontWeight: '700', fontSize: 14 }}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {mode === 'list' ? (
          <>
            <PeriodBar period={period} setPeriod={setPeriod} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {[['all', 'Все'], ['expense', 'Расходы'], ['income', 'Доходы']].map(([k, l]) => (
                <TouchableOpacity key={k} style={[S.chip, filter === k ? S.chipA : S.chipI]} onPress={() => setFilter(k)}>
                  <Text style={filter === k ? S.chipTA : S.chipTI}>{l}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {dates.length === 0 && <Text style={{ color: C.muted2, textAlign: 'center', padding: 30 }}>Пока тихо: записей за этот период нет</Text>}
            {dates.map((d) => (
              <View key={d} style={{ marginBottom: 12 }}>
                <View style={[S.sb, { marginBottom: 8 }]}>
                  <Text style={{ color: C.muted, fontSize: 12, fontWeight: '600' }}>{fmtDayHeader(d)}</Text>
                  <Text style={{ color: net(groups[d]) >= 0 ? C.green : C.red, fontSize: 12, fontWeight: '700' }}>
                    {net(groups[d]) >= 0 ? '+' : '−'}{fmt(net(groups[d]), currency)}
                  </Text>
                </View>
                {renderRows(groups[d])}
              </View>
            ))}
          </>
        ) : (
          <>
            <View style={[S.sb, { marginBottom: 14 }]}>
              <TouchableOpacity style={styles.arrow} onPress={() => calShift(-1)}><Ionicons name="chevron-back" size={20} color={C.text} /></TouchableOpacity>
              <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{MONTHS[cal.m]} {cal.y}</Text>
              <TouchableOpacity style={styles.arrow} onPress={() => calShift(1)}><Ionicons name="chevron-forward" size={20} color={C.text} /></TouchableOpacity>
            </View>
            <View style={[S.row, { marginBottom: 6 }]}>
              {DOW.map((d) => <Text key={d} style={{ flex: 1, color: C.muted, fontSize: 11, textAlign: 'center', fontWeight: '600' }}>{d}</Text>)}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
              {Array.from({ length: firstDow }).map((_, i) => <View key={'e' + i} style={styles.dayCell} />)}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
                const s = ds(d);
                const hasE = expenses.some((e) => e.date === s);
                const hasI = income.some((i) => i.date === s);
                const isSel = s === selDay;
                const isToday = s === todayStr();
                return (
                  <TouchableOpacity key={d} style={[styles.dayCell, isSel && { backgroundColor: C.accent }, isToday && !isSel && { borderWidth: 1, borderColor: C.accent + '88' }]}
                    onPress={() => setSelDay(s)}>
                    <Text style={{ color: isSel ? C.onAccent : C.text, fontSize: 14, fontWeight: '500' }}>{d}</Text>
                    <View style={{ flexDirection: 'row', height: 6, marginTop: 2 }}>
                      {hasE && <View style={[styles.dot, { backgroundColor: isSel ? C.onAccent : C.red }]} />}
                      {hasI && <View style={[styles.dot, { backgroundColor: isSel ? C.onAccent : C.green }]} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={[S.card, S.row, { justifyContent: 'space-between' }]}>
              <View><Text style={{ color: C.muted, fontSize: 11 }}>Расходы за месяц</Text><Text style={{ color: C.red, fontWeight: '700', fontSize: 16 }}>−{fmt(mExp, currency)}</Text></View>
              <View><Text style={{ color: C.muted, fontSize: 11 }}>Доходы за месяц</Text><Text style={{ color: C.green, fontWeight: '700', fontSize: 16 }}>+{fmt(mInc, currency)}</Text></View>
            </View>
            <Text style={S.secLabel}>{fmtDayHeader(selDay)}</Text>
            {dayItems.length === 0
              ? <Text style={{ color: C.muted2, textAlign: 'center', padding: 20 }}>В этот день кошелёк отдыхал</Text>
              : renderRows(dayItems)}
          </>
        )}
      </ScrollView>
    </View>
  );
}

// ══════════════════════════════════════════════════════════
//  ЭКРАН: СТАТИСТИКА
// ══════════════════════════════════════════════════════════
function StatsScreen({ expenses, income, custom, currency, period, setPeriod, kind, setKind }) {
  const r = getRange(period.type, period.anchor);
  const data = (kind === 'expense' ? expenses : income).filter((x) => inRange(x.date, r));
  const total = sumOf(data);
  const color = kind === 'expense' ? C.red : C.green;
  const cats = getCats(kind, custom);

  const rows = cats.map((c) => ({ ...c, total: sumOf(data.filter((x) => (cats.some((k) => k.key === x[typeKey(kind)]) ? x[typeKey(kind)] : 'other') === c.key)) }))
    .filter((c) => c.total > 0).sort((a, b) => b.total - a.total);

  // дней в периоде (для среднего в день): считаем только прошедшие дни
  const daysBetween = (a, b) => Math.round((parseStr(b).getTime() - parseStr(a).getTime()) / 86400000) + 1;
  let days = 1;
  if (period.type === 'all') {
    const ds = [...expenses, ...income].map((x) => x.date).sort();
    days = ds.length ? Math.max(1, daysBetween(ds[0], todayStr())) : 1;
  } else if (period.type !== 'day') {
    const endEff = r.end < todayStr() ? r.end : todayStr();
    days = r.start > todayStr() ? 1 : Math.max(1, daysBetween(r.start, endEff));
  }

  // столбики по дням / месяцам
  let bars = [];
  if (period.type === 'week' || period.type === 'month') {
    const s = parseStr(r.start); const n = period.type === 'week' ? 7 : parseStr(r.end).getDate();
    for (let i = 0; i < n; i++) {
      const d = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i);
      bars.push({ label: period.type === 'week' ? DOW[i] : String(d.getDate()), v: sumOf(data.filter((x) => x.date === toStr(d))) });
    }
  } else if (period.type === 'year') {
    const y = new Date(period.anchor).getFullYear();
    for (let m = 0; m < 12; m++) bars.push({ label: MONTHS_SH[m], v: sumOf(data.filter((x) => x.date.startsWith(`${y}-${pad(m + 1)}`))) });
  }
  const maxBar = Math.max(1, ...bars.map((b) => b.v));

  // последние 6 месяцев (до месяца выбранного периода)
  const allOfKind = kind === 'expense' ? expenses : income;
  const baseD = period.type === 'all' ? new Date() : new Date(period.anchor);
  const monthBars = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(baseD.getFullYear(), baseD.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    monthBars.push({ label: MONTHS_SH[d.getMonth()], v: sumOf(allOfKind.filter((x) => x.date.startsWith(key))), hi: i === 0 });
  }
  const curM = monthBars[5].v; const prevM = monthBars[4].v;
  let monthNote = '';
  if (prevM > 0) {
    const pct = Math.round(((curM - prevM) / prevM) * 100);
    if (pct === 0) monthNote = 'Ровно как в прошлом месяце. Стабильность — тоже навык.';
    else if (kind === 'expense') monthNote = pct < 0 ? `На ${Math.abs(pct)}% меньше, чем в прошлом месяце. Кошелёк доволен.` : `На ${pct}% больше, чем в прошлом месяце. Кошелёк в шоке.`;
    else monthNote = pct > 0 ? `На ${pct}% больше, чем в прошлом месяце. Так держать!` : `На ${Math.abs(pct)}% меньше, чем в прошлом месяце. Бывает.`;
  } else if (curM > 0) monthNote = 'В прошлом месяце записей не было — сравнивать пока не с чем.';

  // по дням недели (в выбранном периоде)
  const DOW_ACC = ['в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу', 'в воскресенье'];
  const dowTotals = DOW.map(() => 0);
  data.forEach((x) => { dowTotals[(parseStr(x.date).getDay() + 6) % 7] += x.amount; });
  const dowMax = Math.max(...dowTotals);
  const dowBars = DOW.map((l, i) => ({ label: l, v: dowTotals[i], hi: dowMax > 0 && dowTotals[i] === dowMax }));

  return (
    <View style={S.screen}>
      <Text style={S.screenTitle}>Статистика</Text>
      <ScrollView style={S.scroll} contentContainerStyle={[S.content, { paddingTop: 4 }]} showsVerticalScrollIndicator={false}>
        <PeriodBar period={period} setPeriod={setPeriod} />
        <View style={[styles.segment, { marginBottom: 14 }]}>
          {[['expense', 'Расходы'], ['income', 'Доходы']].map(([k, l]) => (
            <TouchableOpacity key={k} style={[styles.segBtn, { paddingVertical: 10 }, kind === k && styles.segBtnA]} onPress={() => setKind(k)}>
              <Text style={{ color: kind === k ? C.text : C.muted, fontWeight: '700', fontSize: 14 }}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={S.card}>
          <Text style={S.label}>{kind === 'expense' ? 'Потрачено' : 'Заработано'}</Text>
          <Text style={[S.bigNum, { color }]}>{fmt(total, currency)}</Text>
          <View style={[S.row, { marginTop: 10, justifyContent: 'space-between' }]}>
            <Text style={{ color: C.muted, fontSize: 13 }}>В среднем в день: <Text style={{ color: C.text, fontWeight: '700' }}>{fmt(total / days, currency)}</Text></Text>
            <Text style={{ color: C.muted, fontSize: 13 }}>Операций: <Text style={{ color: C.text, fontWeight: '700' }}>{data.length}</Text></Text>
          </View>
        </View>

        {bars.length > 0 && (
          <View style={S.card}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110 }}>
              {bars.map((b, i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                  <View style={{ width: '70%', height: b.v > 0 ? Math.max(4, (b.v / maxBar) * 100) : 2, backgroundColor: b.v > 0 ? color : C.border2, borderRadius: 3 }} />
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', marginTop: 6 }}>
              {bars.map((b, i) => (
                <Text key={i} style={{ flex: 1, textAlign: 'center', color: C.muted2, fontSize: 9 }}>
                  {period.type === 'month' && !(i === 0 || (i + 1) % 5 === 0) ? '' : b.label}
                </Text>
              ))}
            </View>
          </View>
        )}

        {rows.length > 0 && (
          <View style={S.card}>
            <Text style={S.label}>Доли категорий</Text>
            <View style={{ flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden' }}>
              {rows.map((c) => <View key={c.key} style={{ flex: c.total, backgroundColor: c.color }} />)}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
              {rows.slice(0, 6).map((c) => (
                <View key={c.key} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 14, marginBottom: 6 }}>
                  <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.color, marginRight: 6 }} />
                  <Text style={{ color: C.muted, fontSize: 12 }}>{c.label} {Math.round((c.total / total) * 100)}%</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={S.card}>
          <Text style={S.label}>Последние 6 месяцев</Text>
          <MiniBars bars={monthBars} color={color} />
          {monthNote !== '' && <Text style={{ color: C.muted, fontSize: 13, marginTop: 10 }}>{monthNote}</Text>}
        </View>

        {data.length > 0 && (
          <View style={S.card}>
            <Text style={S.label}>По дням недели</Text>
            <MiniBars bars={dowBars} color={color} />
            {dowMax > 0 && (
              <Text style={{ color: C.muted, fontSize: 13, marginTop: 10 }}>
                {kind === 'expense' ? 'Больше всего трат — ' : 'Чаще всего деньги приходят '}{DOW_ACC[dowTotals.indexOf(dowMax)]}.
              </Text>
            )}
          </View>
        )}

        <Text style={S.secLabel}>Куда ушло по категориям</Text>
        {rows.length === 0 && <Text style={{ color: C.muted2, textAlign: 'center', padding: 30 }}>Считать нечего. Либо ты молодец, либо ещё ничего не записал.</Text>}
        {rows.map((c) => (
          <View key={c.key} style={[S.card, { padding: 14, marginBottom: 8 }]}>
            <View style={S.sb}>
              <View style={S.row}>
                <CatIcon cat={c} size={38} />
                <Text style={{ color: C.text, fontWeight: '600', fontSize: 14, marginLeft: 10 }}>{c.label}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 14 }}>{fmt(c.total, currency)}</Text>
                <Text style={{ color: C.muted, fontSize: 11 }}>{Math.round((c.total / total) * 100)}%</Text>
              </View>
            </View>
            <View style={{ marginTop: 10 }}><ProgressBar value={c.total} max={total} color={c.color} /></View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

// ══════════════════════════════════════════════════════════
//  ЦЕЛИ НАКОПЛЕНИЯ (внутри экрана «Счета»)
// ══════════════════════════════════════════════════════════
function GoalsPane({ goals, currency, onAddGoal, onDeleteGoal, onMoveGoal }) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName]       = useState('');
  const [target, setTarget]   = useState('');
  const [icon, setIcon]       = useState(GOAL_ICONS[0]);
  const [color, setColor]     = useState(NEW_CAT_COLORS[7]);
  const [move, setMove]       = useState(null); // { goal, mode: 'in' | 'out' }
  const [amount, setAmount]   = useState('');

  const num = (t) => parseFloat(String(t).replace(',', '.')) || 0;
  const create = () => {
    if (!name.trim()) { Alert.alert('На что копим?', 'Назови цель — так веселее копить.'); return; }
    if (num(target) <= 0) { Alert.alert('Нужна сумма', 'Сколько нужно накопить? Больше нуля, пожалуйста.'); return; }
    onAddGoal({ id: Date.now().toString(), name: name.trim(), target: num(target), saved: 0, icon, color });
    setName(''); setTarget(''); setIcon(GOAL_ICONS[0]); setShowAdd(false);
  };
  const doMove = () => {
    const n = num(amount);
    if (n <= 0) { Alert.alert('Так не пойдёт', 'Введи сумму больше нуля.'); return; }
    if (move.mode === 'out' && n > move.goal.saved) { Alert.alert('Столько тут нет', `В копилке только ${fmt(move.goal.saved, currency)}.`); return; }
    onMoveGoal(move.goal.id, move.mode === 'in' ? n : -n);
    setMove(null); setAmount('');
  };
  const total = goals.reduce((t, g) => t + g.saved, 0);
  const hint = (p) => (p >= 100 ? 'Цель достигнута. Можно тратить (но это не точно).' : p >= 90 ? 'Почти там — главное, не трогать!' : p >= 50 ? 'Больше половины позади.' : p > 0 ? 'Начало положено.' : 'Пока пусто, но всё впереди.');

  return (
    <>
      {goals.length > 0 && (
        <View style={S.card}>
          <Text style={S.label}>Отложено на цели</Text>
          <Text style={[S.bigNum, { color: C.accent }]}>{fmt(total, currency)}</Text>
        </View>
      )}
      {goals.map((g) => {
        const p = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
        return (
          <View key={g.id} style={S.card}>
            <View style={S.row}>
              <CatIcon cat={g} size={46} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }} numberOfLines={1}>{g.name}</Text>
                <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{fmt(g.saved, currency)} из {fmt(g.target, currency)}</Text>
              </View>
              <Text style={{ color: g.color, fontWeight: '800', fontSize: 18 }}>{p}%</Text>
            </View>
            <View style={{ marginTop: 12 }}><ProgressBar value={g.saved} max={g.target} color={g.color} /></View>
            <Text style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>
              {hint(p)}{p < 100 ? ` Осталось ${fmt(g.target - g.saved, currency)}.` : ''}
            </Text>
            <View style={[S.row, { marginTop: 12 }]}>
              <TouchableOpacity style={[styles.goalBtn, { backgroundColor: C.accent }]} onPress={() => { setMove({ goal: g, mode: 'in' }); setAmount(''); }}>
                <Text style={{ color: C.onAccent, fontWeight: '700', fontSize: 14 }}>Отложить</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.goalBtn, { borderWidth: 1, borderColor: C.border2, marginLeft: 8 }]} onPress={() => { setMove({ goal: g, mode: 'out' }); setAmount(''); }}>
                <Text style={{ color: C.muted, fontWeight: '600', fontSize: 14 }}>Забрать</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }} />
              <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={() => Alert.alert('Удалить цель?', `«${g.name}» исчезнет вместе с накопленным в ней (${fmt(g.saved, currency)}).`, [
                  { text: 'Оставить', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => onDeleteGoal(g.id) }])}>
                <Ionicons name="trash-outline" size={20} color={C.muted2} />
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      {goals.length === 0 && !showAdd && (
        <View style={{ alignItems: 'center', padding: 24 }}>
          <Ionicons name="flag-outline" size={52} color={C.muted2} style={{ marginBottom: 10 }} />
          <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 21 }}>Целей нет. Самое время помечтать:{'\n'}на что копим?</Text>
        </View>
      )}

      <TouchableOpacity style={S.btnY} onPress={() => setShowAdd((v) => !v)}>
        <Text style={S.btnYT}>{showAdd ? 'Передумал' : 'Новая цель'}</Text>
      </TouchableOpacity>
      {showAdd && (
        <View style={S.card}>
          <TextInput style={S.input} placeholder="На что копим? Например, «Новый телефон»" placeholderTextColor={C.muted2} value={name} onChangeText={setName} maxLength={30} />
          <TextInput style={S.input} placeholder={`Сколько нужно (${(CURRENCIES[currency] || CURRENCIES.RUB).symbol})`} placeholderTextColor={C.muted2} keyboardType="numeric" value={target} onChangeText={setTarget} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
            {GOAL_ICONS.map((n) => (
              <TouchableOpacity key={n} onPress={() => setIcon(n)} style={[styles.emojiBtn, icon === n && { borderColor: color, backgroundColor: color + '22' }]}>
                <Ionicons name={n} size={24} color={icon === n ? color : C.muted} />
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
            {NEW_CAT_COLORS.map((c) => (
              <TouchableOpacity key={c} onPress={() => setColor(c)} style={[styles.colorDot, { backgroundColor: c }, color === c && { borderWidth: 3, borderColor: C.text }]} />
            ))}
          </View>
          <TouchableOpacity style={S.btnY} onPress={create}><Text style={S.btnYT}>Создать цель</Text></TouchableOpacity>
        </View>
      )}

      <Modal visible={!!move} transparent animationType="slide" onRequestClose={() => setMove(null)}>
        <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={() => setMove(null)} />
        <View style={S.sheet}>
          <Text style={S.sheetTitle}>{move && move.mode === 'in' ? 'Отложить в копилку' : 'Забрать из копилки'}</Text>
          {move && <Text style={{ color: C.muted, textAlign: 'center', marginBottom: 14 }}>{move.goal.name} · сейчас {fmt(move.goal.saved, currency)}</Text>}
          <TextInput style={S.input} placeholder="Сумма" placeholderTextColor={C.muted2} keyboardType="numeric" value={amount} onChangeText={setAmount} />
          <TouchableOpacity style={S.btnY} onPress={doMove}><Text style={S.btnYT}>{move && move.mode === 'in' ? 'Отложить' : 'Забрать'}</Text></TouchableOpacity>
          <TouchableOpacity style={S.btnO} onPress={() => setMove(null)}><Text style={S.btnOT}>Отмена</Text></TouchableOpacity>
        </View>
      </Modal>
    </>
  );
}

// ══════════════════════════════════════════════════════════
//  ЭКРАН: СЧЕТА (карты и цели)
// ══════════════════════════════════════════════════════════
function AccountsScreen({ cards, expenses, currency, onAddCard, onDeleteCard, onTopUp, goals, onAddGoal, onDeleteGoal, onMoveGoal }) {
  const [view, setView]       = useState('cards');
  const [showAdd, setShowAdd]   = useState(false);
  const [topUp, setTopUp]       = useState(null);
  const [name, setName]         = useState('');
  const [balance, setBalance]   = useState('');
  const [color, setColor]       = useState(CARD_COLORS[0]);
  const [topAmount, setTopAmount] = useState('');

  const addCard = () => {
    if (!name.trim()) { Alert.alert('Так не пойдёт', 'У карты должно быть название.'); return; }
    onAddCard({ id: Date.now().toString(), name: name.trim(), balance: parseFloat(balance.replace(',', '.')) || 0, color });
    setName(''); setBalance(''); setColor(CARD_COLORS[0]); setShowAdd(false);
  };
  const doTopUp = () => {
    const n = parseFloat(topAmount.replace(',', '.'));
    if (!n || n <= 0) { Alert.alert('Так не пойдёт', 'Введи сумму больше нуля.'); return; }
    onTopUp(topUp.id, n); setTopAmount(''); setTopUp(null);
  };
  const total = cards.reduce((s, c) => s + c.balance, 0);

  return (
    <View style={S.screen}>
      <Text style={S.screenTitle}>Счета</Text>
      <ScrollView style={S.scroll} contentContainerStyle={[S.content, { paddingTop: 4 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.segment, { marginBottom: 14 }]}>
          {[['cards', 'Карты'], ['goals', 'Цели']].map(([k, l]) => (
            <TouchableOpacity key={k} style={[styles.segBtn, { paddingVertical: 10 }, view === k && styles.segBtnA]} onPress={() => setView(k)}>
              <Text style={{ color: view === k ? C.text : C.muted, fontWeight: '700', fontSize: 14 }}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {view === 'goals' ? (
          <GoalsPane goals={goals} currency={currency} onAddGoal={onAddGoal} onDeleteGoal={onDeleteGoal} onMoveGoal={onMoveGoal} />
        ) : (
        <>
        {cards.length > 0 && (
          <View style={[S.card, { borderColor: C.purple + '44' }]}>
            <Text style={S.label}>Всего на картах</Text>
            <Text style={[S.bigNum, { color: C.purple }]}>{fmt(total, currency)}</Text>
          </View>
        )}
        {cards.map((card) => {
          const spent = sumOf(expenses.filter((e) => e.cardId === card.id));
          return (
            <View key={card.id} style={[styles.bankCard, { backgroundColor: card.color }]}>
              <View style={S.sb}>
                <Text style={{ color: '#ffffffCC', fontSize: 14, fontWeight: '600' }}>{card.name}</Text>
                <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  onPress={() => Alert.alert('Удалить карту?', `«${card.name}» исчезнет из приложения. Деньги в банке, конечно, останутся.`, [
                    { text: 'Оставить', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => onDeleteCard(card.id) }])}>
                  <Ionicons name="close" size={20} color="#ffffff99" />
                </TouchableOpacity>
              </View>
              <Text style={{ color: '#fff', fontSize: 32, fontWeight: '800', marginVertical: 12 }}>{fmt(card.balance, currency)}</Text>
              <Text style={{ color: '#ffffff88', fontSize: 12 }}>Потрачено с карты: {fmt(spent, currency)}</Text>
              <TouchableOpacity style={styles.cardBtn} onPress={() => { setTopUp(card); setTopAmount(''); }}>
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>+ Пополнить</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <TouchableOpacity style={S.btnY} onPress={() => setShowAdd((v) => !v)}>
          <Text style={S.btnYT}>{showAdd ? 'Передумал' : 'Добавить карту'}</Text>
        </TouchableOpacity>
        {showAdd && (
          <View style={[S.card, { borderColor: C.accent + '44' }]}>
            <TextInput style={S.input} placeholder="Как назвать карту? Например, «Сбер»" placeholderTextColor={C.muted2} value={name} onChangeText={setName} />
            <TextInput style={S.input} placeholder={`Начальный баланс (${(CURRENCIES[currency] || CURRENCIES.RUB).symbol})`} placeholderTextColor={C.muted2}
              keyboardType="numeric" value={balance} onChangeText={setBalance} />
            <View style={{ flexDirection: 'row', marginBottom: 14 }}>
              {CARD_COLORS.map((c) => (
                <TouchableOpacity key={c} onPress={() => setColor(c)} style={[styles.colorDot, { backgroundColor: c, borderWidth: 2, borderColor: color === c ? C.accent : C.border2 }]} />
              ))}
            </View>
            <TouchableOpacity style={S.btnY} onPress={addCard}><Text style={S.btnYT}>Добавить карту</Text></TouchableOpacity>
          </View>
        )}
        {cards.length === 0 && !showAdd && (
          <View style={{ alignItems: 'center', padding: 30 }}>
            <Ionicons name="card-outline" size={52} color={C.muted2} style={{ marginBottom: 10 }} />
            <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 21 }}>Карт пока нет — пустовато.{'\n'}Добавь первую, и траты можно будет списывать с неё.</Text>
          </View>
        )}

        <Modal visible={!!topUp} transparent animationType="slide" onRequestClose={() => setTopUp(null)}>
          <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={() => setTopUp(null)} />
          <View style={S.sheet}>
            <Text style={S.sheetTitle}>Пополнить карту</Text>
            {topUp && <Text style={{ color: C.muted, textAlign: 'center', marginBottom: 14 }}>{topUp.name}</Text>}
            <TextInput style={S.input} placeholder="Сумма" placeholderTextColor={C.muted2} keyboardType="numeric" value={topAmount} onChangeText={setTopAmount} />
            <TouchableOpacity style={S.btnG} onPress={doTopUp}><Text style={S.btnYT}>Пополнить</Text></TouchableOpacity>
            <TouchableOpacity style={S.btnO} onPress={() => setTopUp(null)}><Text style={S.btnOT}>Отмена</Text></TouchableOpacity>
          </View>
        </Modal>
        </>
        )}
      </ScrollView>
    </View>
  );
}

// ══════════════════════════════════════════════════════════
//  ЭКРАН: БОЛЬШЕ (настройки)
// ══════════════════════════════════════════════════════════
function MoreScreen({ themeName, setTheme, budget, setBudget, currency, setCurrency, expenses, income, cards, onClear }) {
  const [budgetInput, setBudgetInput] = useState(budget ? String(budget) : '');
  const [saved, setSaved]       = useState(false);
  const [showCurr, setShowCurr] = useState(false);
  const curr = CURRENCIES[currency] || CURRENCIES.RUB;

  const saveBudget = () => {
    const n = parseFloat(budgetInput.replace(',', '.'));
    setBudget(isNaN(n) ? 0 : n); setSaved(true); setTimeout(() => setSaved(false), 2000);
  };
  const confirmClear = () => Alert.alert('Точно всё стереть?', 'Траты, доходы, карты и цели исчезнут навсегда. Вернуть не получится.', [
    { text: 'Оставить', style: 'cancel' }, { text: 'Стереть всё', style: 'destructive', onPress: onClear }]);
  const totalInc = sumOf(income); const totalExp = sumOf(expenses);

  return (
    <View style={S.screen}>
      <Text style={S.screenTitle}>Больше</Text>
      <ScrollView style={S.scroll} contentContainerStyle={[S.content, { paddingTop: 4 }]} showsVerticalScrollIndicator={false}>
        <View style={S.card}>
          <Head icon="globe-outline">Валюта</Head>
          <Text style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>В какой валюте показывать суммы</Text>
          <TouchableOpacity style={[S.input, S.sb, { marginBottom: 0 }]} onPress={() => setShowCurr(true)}>
            <View style={S.row}>
              <Text style={{ fontSize: 24, marginRight: 10 }}>{curr.flag}</Text>
              <View><Text style={{ color: C.text, fontWeight: '600', fontSize: 15 }}>{curr.label}</Text>
                <Text style={{ color: C.muted, fontSize: 12 }}>{currency} · {curr.symbol}</Text></View>
            </View>
            <Text style={{ color: C.accent, fontSize: 14 }}>Изменить ▾</Text>
          </TouchableOpacity>
          <PickerModal visible={showCurr} onClose={() => setShowCurr(false)} options={CURRENCIES} value={currency} onChange={setCurrency} title="Выберите валюту" />
        </View>

        <View style={S.card}>
          <Head icon="color-palette-outline">Тема</Head>
          <Text style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>Светлая или чёрная — как глазам удобнее</Text>
          <View style={[styles.segment, { marginBottom: 0 }]}>
            {[['light', 'Светлая', 'sunny-outline'], ['dark', 'Чёрная', 'moon-outline']].map(([k, l, ic]) => (
              <TouchableOpacity key={k} style={[styles.segBtn, { paddingVertical: 12, flexDirection: 'row', justifyContent: 'center' }, themeName === k && styles.segBtnA]} onPress={() => setTheme(k)}>
                <Ionicons name={ic} size={18} color={themeName === k ? C.text : C.muted} />
                <Text style={{ color: themeName === k ? C.text : C.muted, fontWeight: '700', fontSize: 14, marginLeft: 8 }}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={S.card}>
          <Head icon="cash-outline">Лимит на месяц</Head>
          <Text style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>Сколько можно потратить за месяц (0 — без лимита, живём смело)</Text>
          <TextInput style={S.input} placeholder={`Сумма (${curr.symbol})`} placeholderTextColor={C.muted2} keyboardType="numeric" value={budgetInput} onChangeText={setBudgetInput} />
          <TouchableOpacity style={[S.btnY, saved && { backgroundColor: C.green }]} onPress={saveBudget}>
            <Text style={S.btnYT}>{saved ? 'Готово!' : 'Сохранить лимит'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={S.secLabel}>Твои цифры</Text>
        {[
          ['Записей о тратах', `${expenses.length}`, C.text],
          ['Записей о доходах', `${income.length}`, C.text],
          ['Карт', `${cards.length}`, C.text],
          ['Потрачено', fmt(totalExp, currency), C.red],
          ['Получено', fmt(totalInc, currency), C.green],
        ].map(([l, v, col]) => (
          <View key={l} style={[S.card, S.sb, { padding: 14, marginBottom: 8 }]}>
            <Text style={{ color: C.muted, fontSize: 14 }}>{l}</Text>
            <Text style={{ color: col, fontWeight: '600', fontSize: 14 }}>{v}</Text>
          </View>
        ))}

        <View style={[S.card, { borderColor: C.red + '44', marginTop: 8 }]}>
          <Head icon="warning-outline" color={C.red} textColor={C.red}>Красная кнопка</Head>
          <Text style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>Сотрёт всё приложение до чистого листа</Text>
          <TouchableOpacity style={[S.btnO, { borderColor: C.red + '66' }]} onPress={confirmClear}>
            <Text style={{ color: C.red, fontSize: 15, fontWeight: '600' }}>Стереть всё</Text>
          </TouchableOpacity>
        </View>

        <View style={{ alignItems: 'center', paddingVertical: 28 }}>
          <Text style={{ color: C.accent, fontSize: 20, fontWeight: '800', letterSpacing: -0.5 }}>Spend<Text style={{ color: C.text }}>ly</Text></Text>
          <Text style={{ color: C.muted, fontSize: 13, marginTop: 6 }}>App by <Text style={{ color: C.accent, fontWeight: '700' }}>Ruziev</Text></Text>
          <Text style={{ color: C.muted2, fontSize: 11, marginTop: 4 }}>v3.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ══════════════════════════════════════════════════════════
//  НИЖНЯЯ НАВИГАЦИЯ
// ══════════════════════════════════════════════════════════
const TABS = [
  { id: 'accounts',   icon: 'wallet',     label: 'Счета' },
  { id: 'categories', icon: 'apps',       label: 'Категории' },
  { id: 'operations', icon: 'receipt',    label: 'Операции' },
  { id: 'stats',      icon: 'pie-chart',  label: 'Статистика' },
  { id: 'more',       icon: 'settings',   label: 'Больше' },
];

function BottomNav({ tab, setTab }) {
  return (
    <View style={styles.navBar}>
      {TABS.map((t) => {
        const active = tab === t.id;
        return (
          <TouchableOpacity key={t.id} style={styles.navBtn} onPress={() => setTab(t.id)} activeOpacity={0.7}>
            <View style={[styles.navPill, active && { backgroundColor: C.navPill }]}>
              <Ionicons name={active ? t.icon : t.icon + '-outline'} size={22} color={active ? C.navText : C.muted} />
            </View>
            <Text style={{ fontSize: 11, marginTop: 3, color: active ? C.navText : C.muted, fontWeight: active ? '700' : '500' }}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ══════════════════════════════════════════════════════════
//  КОРЕНЬ ПРИЛОЖЕНИЯ
// ══════════════════════════════════════════════════════════
const save = async (key, value) => { try { await AsyncStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)); } catch {} };
const load = async (key, fallback) => { try { const d = await AsyncStorage.getItem(key); return d ? JSON.parse(d) : fallback; } catch { return fallback; } };

export default function App() {
  const [tab, setTab]         = useState('categories');
  const [expenses, setExpenses] = useState([]);
  const [income, setIncome]   = useState([]);
  const [cards, setCards]     = useState([]);
  const [goals, setGoals]     = useState([]);
  const [custom, setCustom]   = useState({ expense: [], income: [] });
  const [budget, setBudgetVal]     = useState(0);
  const [currency, setCurrencyVal] = useState('RUB');
  const [hide, setHideVal]    = useState(false);
  const [themeName, setThemeName] = useState('light');
  const [loaded, setLoaded]   = useState(false);
  const [period, setPeriod]   = useState({ type: 'month', anchor: Date.now() });
  const [kind, setKind]       = useState('expense');
  const [sheet, setSheet]     = useState(null);

  useEffect(() => {
    (async () => {
      setExpenses(await load(SK_EXP, []));
      setIncome(await load(SK_INC, []));
      setCards(await load(SK_CARDS, []));
      setGoals(await load(SK_GOALS, []));
      setCustom(await load(SK_CATS, { expense: [], income: [] }));
      setBudgetVal(Number(await load(SK_BUDGET, 0)) || 0);
      // валюта хранится простой строкой (RUB), а не JSON
      try { const cur = await AsyncStorage.getItem(SK_CURRENCY); if (cur) setCurrencyVal(cur.replace(/^"|"$/g, '')); } catch {}
      setHideVal(!!(await load(SK_HIDE, false)));
      try { const th = await AsyncStorage.getItem(SK_THEME); const nm = th ? th.replace(/^"|"$/g, '') : 'light'; if (THEMES[nm]) { applyTheme(nm); setThemeName(nm); } } catch {}
      setLoaded(true);
    })();
  }, []);

  const setBudget   = useCallback((v) => { setBudgetVal(v); save(SK_BUDGET, String(v)); }, []);
  const setCurrency = useCallback((v) => { setCurrencyVal(v); save(SK_CURRENCY, v); }, []);
  const setHide     = useCallback((v) => { setHideVal(v); save(SK_HIDE, v); }, []);
  const setTheme    = useCallback((n) => { applyTheme(n); setThemeName(n); save(SK_THEME, n); }, []);

  const adjustCard = (id, delta) => {
    const m = cards.map((c) => (c.id === id ? { ...c, balance: c.balance + delta } : c));
    setCards(m); save(SK_CARDS, m);
  };

  const addOperation = (type, item) => {
    if (type === 'expense') { const n = [item, ...expenses]; setExpenses(n); save(SK_EXP, n); if (item.cardId) adjustCard(item.cardId, -item.amount); }
    else                    { const n = [item, ...income];   setIncome(n);   save(SK_INC, n); if (item.cardId) adjustCard(item.cardId, +item.amount); }
    setSheet(null);
  };
  const deleteExpense = (id) => {
    const it = expenses.find((e) => e.id === id); const n = expenses.filter((e) => e.id !== id);
    setExpenses(n); save(SK_EXP, n); if (it && it.cardId) adjustCard(it.cardId, +it.amount);
  };
  const deleteIncome = (id) => {
    const it = income.find((e) => e.id === id); const n = income.filter((e) => e.id !== id);
    setIncome(n); save(SK_INC, n); if (it && it.cardId) adjustCard(it.cardId, -it.amount);
  };

  const addCard    = (c) => { const n = [...cards, c]; setCards(n); save(SK_CARDS, n); };
  const deleteCard = (id) => { const n = cards.filter((c) => c.id !== id); setCards(n); save(SK_CARDS, n); };
  const topUpCard  = (id, amount) => adjustCard(id, amount);

  const addGoal    = (g) => { const n = [...goals, g]; setGoals(n); save(SK_GOALS, n); };
  const deleteGoal = (id) => { const n = goals.filter((g) => g.id !== id); setGoals(n); save(SK_GOALS, n); };
  const moveGoal   = (id, delta) => { const n = goals.map((g) => (g.id === id ? { ...g, saved: Math.max(0, g.saved + delta) } : g)); setGoals(n); save(SK_GOALS, n); };

  const addCategory = (type, cat) => { const n = { ...custom, [type]: [...(custom[type] || []), cat] }; setCustom(n); save(SK_CATS, n); };
  const deleteCategory = (type, key) => { const n = { ...custom, [type]: (custom[type] || []).filter((c) => c.key !== key) }; setCustom(n); save(SK_CATS, n); };

  const clearAll = () => {
    setExpenses([]); setIncome([]); setCards([]); setGoals([]);
    save(SK_EXP, []); save(SK_INC, []); save(SK_CARDS, []); save(SK_GOALS, []);
  };

  if (!loaded) {
    return (
      <View style={[S.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle={C.statusBar} backgroundColor={C.bg} />
        <Text style={{ color: C.accent, fontSize: 36, fontWeight: '800' }}>Spend<Text style={{ color: C.text }}>ly</Text></Text>
        <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} />
      </View>
    );
  }

  return (
    <View key={themeName} style={S.screen}>
      <StatusBar barStyle={C.statusBar} backgroundColor={C.bg} />

      {tab === 'accounts' && <AccountsScreen cards={cards} expenses={expenses} currency={currency} onAddCard={addCard} onDeleteCard={deleteCard} onTopUp={topUpCard} goals={goals} onAddGoal={addGoal} onDeleteGoal={deleteGoal} onMoveGoal={moveGoal} />}
      {tab === 'categories' && (
        <CategoriesScreen expenses={expenses} income={income} custom={custom} currency={currency} budget={budget} hide={hide} setHide={setHide}
          period={period} setPeriod={setPeriod} kind={kind} setKind={setKind}
          onOpenAdd={(type, cat) => setSheet({ type, cat })} onAddCategory={addCategory} onDeleteCategory={deleteCategory} />
      )}
      {tab === 'operations' && (
        <OperationsScreen expenses={expenses} income={income} cards={cards} custom={custom} currency={currency}
          period={period} setPeriod={setPeriod} onDeleteExpense={deleteExpense} onDeleteIncome={deleteIncome} />
      )}
      {tab === 'stats' && <StatsScreen expenses={expenses} income={income} custom={custom} currency={currency} period={period} setPeriod={setPeriod} kind={kind} setKind={setKind} />}
      {tab === 'more' && <MoreScreen themeName={themeName} setTheme={setTheme} budget={budget} setBudget={setBudget} currency={currency} setCurrency={setCurrency} expenses={expenses} income={income} cards={cards} onClear={clearAll} />}

      <BottomNav tab={tab} setTab={setTab} />

      <AddSheet sheet={sheet} custom={custom} cards={cards} currency={currency} onSave={addOperation} onClose={() => setSheet(null)} />
    </View>
  );
}

// ── Дополнительные стили ───────────────────────────────────
const buildStyles = () => StyleSheet.create({
  arrow:   { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: C.card },
  arrowSm: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: C.card2 },
  arrowT:  { color: C.text, fontSize: 22, marginTop: -2 },
  segment: { flexDirection: 'row', backgroundColor: C.segBg || C.card, borderRadius: 18, padding: 4, borderWidth: 1, borderColor: C.border },
  segBtn:  { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 14 },
  segBtnA: { backgroundColor: C.segActive, borderWidth: 1, borderColor: C.border2, ...(C.shadow ? SHADOW : null) },
  grid:    { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 14 },
  tile:    { width: TILE_W, flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.shadow ? C.border : C.border2, borderRadius: 20, padding: 8, marginBottom: 10, ...(C.shadow ? SHADOW : null) },
  tileAdd: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  tileIcon:{ width: 40, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  txIcon:  { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mOpt:    { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 14, marginBottom: 6, backgroundColor: C.card2 },
  mOptA:   { backgroundColor: C.accent + '18', borderWidth: 1, borderColor: C.accent + '55' },
  check:   { width: 24, height: 24, borderRadius: 12, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  catChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1 },
  key:     { flex: 1, height: 52, marginHorizontal: 4, borderRadius: 14, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' },
  emojiBtn:{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border2, marginRight: 8, marginBottom: 8, backgroundColor: C.card2 },
  colorDot:{ width: 34, height: 34, borderRadius: 17, marginRight: 10, marginBottom: 8 },
  dayCell: { width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, marginVertical: 2 },
  dot:     { width: 5, height: 5, borderRadius: 3, marginHorizontal: 1 },
  bankCard:{ borderRadius: 22, padding: 22, marginBottom: 14 },
  cardBtn: { alignSelf: 'flex-start', backgroundColor: '#ffffff26', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, marginTop: 14 },
  navBar:  { flexDirection: 'row', backgroundColor: C.nav, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 24 : 14 },
  navBtn:  { flex: 1, alignItems: 'center' },
  navPill: { width: 58, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  goalBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 14, alignItems: 'center' },
});

// ── Смена темы: перезаполняем палитру и пересобираем стили ──
function applyTheme(name) {
  Object.assign(C, THEMES[name] || THEMES.light);
  S = buildS();
  styles = buildStyles();
}
applyTheme('light');
