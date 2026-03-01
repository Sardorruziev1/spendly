// ============================================================
//  SPENDLY — React Native (Expo Snack)
//  Вставьте весь этот код в App.js на snack.expo.dev
//  Зависимости: expo, react-native, @react-native-async-storage/async-storage
//  В Expo Snack добавьте в package.json:
//  "@react-native-async-storage/async-storage": "1.18.2"
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Dimensions, Platform, StatusBar,
  FlatList, Modal, Alert, ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Константы ─────────────────────────────────────────────
const SK_EXP      = 'spendly:expenses';
const SK_INC      = 'spendly:income';
const SK_BUDGET   = 'spendly:budget';
const SK_CURRENCY = 'spendly:currency';

const { width: SW } = Dimensions.get('window');

// ── Валюты ────────────────────────────────────────────────
const CURRENCIES = {
  RUB: { label: 'Российский рубль',    symbol: '₽',   flag: '🇷🇺' },
  USD: { label: 'Доллар США',          symbol: '$',   flag: '🇺🇸' },
  TJS: { label: 'Таджикский сомони',   symbol: 'смн', flag: '🇹🇯' },
  EUR: { label: 'Евро',                symbol: '€',   flag: '🇪🇺' },
  KZT: { label: 'Казахстанский тенге', symbol: '₸',   flag: '🇰🇿' },
  UZS: { label: 'Узбекский сум',       symbol: 'сум', flag: '🇺🇿' },
};

// ── Категории расходов ────────────────────────────────────
const CATEGORIES = {
  food:          { label: 'Еда',         emoji: '🍔', color: '#FF6B6B' },
  transport:     { label: 'Транспорт',   emoji: '🚗', color: '#4ECDC4' },
  entertainment: { label: 'Развлечения', emoji: '🎮', color: '#FFE66D' },
  health:        { label: 'Здоровье',    emoji: '💊', color: '#A8E063' },
  shopping:      { label: 'Покупки',     emoji: '🛍️', color: '#C77DFF' },
  utilities:     { label: 'Коммуналка',  emoji: '🏠', color: '#74B9FF' },
  education:     { label: 'Образование', emoji: '📚', color: '#FD79A8' },
  other:         { label: 'Другое',      emoji: '📦', color: '#FDCB6E' },
};

// ── Источники доходов ─────────────────────────────────────
const INCOME_SOURCES = {
  salary:    { label: 'Зарплата',  emoji: '💼', color: '#4ECDC4' },
  freelance: { label: 'Фриланс',   emoji: '💻', color: '#A8E063' },
  gift:      { label: 'Подарок',   emoji: '🎁', color: '#FD79A8' },
  transfer:  { label: 'Перевод',   emoji: '💸', color: '#74B9FF' },
  other:     { label: 'Другое',    emoji: '📦', color: '#FDCB6E' },
};

// ── Дефолтные данные ──────────────────────────────────────
const DEFAULT_EXPENSES = [
  { id: 'e1', amount: 4500,  category: 'food',          date: '2025-02-28', comment: 'Продукты' },
  { id: 'e2', amount: 1200,  category: 'transport',     date: '2025-02-27', comment: 'Такси' },
  { id: 'e3', amount: 8900,  category: 'entertainment', date: '2025-02-26', comment: 'Кино + ужин' },
  { id: 'e4', amount: 2300,  category: 'health',        date: '2025-02-25', comment: 'Аптека' },
  { id: 'e5', amount: 15000, category: 'shopping',      date: '2025-02-24', comment: 'Куртка' },
  { id: 'e6', amount: 5500,  category: 'utilities',     date: '2025-02-21', comment: 'Коммуналка' },
];

const DEFAULT_INCOME = [
  { id: 'i1', amount: 85000, source: 'salary',    date: '2025-02-01', comment: 'Зарплата' },
  { id: 'i2', amount: 12000, source: 'freelance', date: '2025-02-10', comment: 'Проект' },
];

// ── Хелперы ───────────────────────────────────────────────
const fmt = (n, curr = 'RUB') => {
  const c = CURRENCIES[curr] || CURRENCIES.RUB;
  return `${Math.round(Math.abs(n)).toLocaleString('ru-RU')} ${c.symbol}`;
};

const fmtDate = (d) => {
  const date = new Date(d);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
};

const todayStr = () => new Date().toISOString().slice(0, 10);
const monthPfx = () => new Date().toISOString().slice(0, 7);

// ── Цвета ─────────────────────────────────────────────────
const C = {
  bg:      '#0A0A0A',
  card:    '#141414',
  border:  '#1F1F1F',
  border2: '#2A2A2A',
  input:   '#1A1A1A',
  text:    '#EEEEEE',
  muted:   '#666666',
  muted2:  '#444444',
  accent:  '#E8FF3A',
  teal:    '#4ECDC4',
  red:     '#FF6B6B',
  green:   '#A8E063',
};

// ── Общие стили ───────────────────────────────────────────
const S = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 100 },
  card: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
  },
  label: { color: C.muted, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 },
  title: { color: C.text, fontSize: 22, fontWeight: '800', marginBottom: 4 },
  bigNum: { color: C.text, fontSize: 40, fontWeight: '800', letterSpacing: -1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  spaceBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  input: {
    backgroundColor: C.input,
    borderWidth: 1,
    borderColor: C.border2,
    borderRadius: 12,
    color: C.text,
    padding: 14,
    fontSize: 15,
    marginBottom: 10,
  },
  btnPrimary: {
    backgroundColor: C.accent,
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    marginBottom: 8,
  },
  btnPrimaryText: { color: '#000', fontSize: 15, fontWeight: '700' },
  btnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: C.border2,
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    marginBottom: 8,
  },
  btnSecondaryText: { color: C.muted, fontSize: 15 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
  },
  chipActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipInactive: { backgroundColor: C.input, borderColor: C.border2 },
  chipTextActive: { color: '#000', fontSize: 12, fontWeight: '700' },
  chipTextInactive: { color: C.muted, fontSize: 12, fontWeight: '600' },
  sectionLabel: {
    color: C.muted2, fontSize: 11, letterSpacing: 1,
    textTransform: 'uppercase', marginBottom: 10, marginTop: 4,
  },
});

// ── Компонент: карточка транзакции ────────────────────────
function TxCard({ item, isIncome, currency, onDelete }) {
  const map = isIncome ? INCOME_SOURCES : CATEGORIES;
  const key = isIncome ? item.source : item.category;
  const cat = map[key] || { emoji: '📦', color: '#888', label: 'Другое' };

  return (
    <View style={[S.card, { padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center' }]}>
      <View style={[styles.txIcon, { backgroundColor: cat.color + '22' }]}>
        <Text style={{ fontSize: 22 }}>{cat.emoji}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ color: C.text, fontWeight: '600', fontSize: 14 }} numberOfLines={1}>
          {item.comment || cat.label}
        </Text>
        <View style={S.row}>
          <View style={[styles.tag, { backgroundColor: cat.color + '22', borderColor: cat.color + '44' }]}>
            <Text style={{ color: cat.color, fontSize: 11, fontWeight: '600' }}>{cat.emoji} {cat.label}</Text>
          </View>
          <Text style={{ color: C.muted, fontSize: 11, marginLeft: 8 }}>{fmtDate(item.date)}</Text>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: isIncome ? C.teal : C.accent, fontWeight: '700', fontSize: 15 }}>
          {isIncome ? '+' : '−'}{fmt(item.amount, currency)}
        </Text>
        <TouchableOpacity onPress={() => onDelete(item.id)}>
          <Text style={{ color: C.muted2, fontSize: 11, marginTop: 2 }}>удалить</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Компонент: прогресс-бар ───────────────────────────────
function ProgressBar({ value, max, color = C.accent }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <View style={{ height: 5, backgroundColor: '#222', borderRadius: 3, overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${pct}%`, backgroundColor: color, borderRadius: 3 }} />
    </View>
  );
}

// ── Компонент: пикер (модальный) ──────────────────────────
function PickerModal({ visible, onClose, options, value, onChange, title }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose} />
      <View style={styles.modalSheet}>
        <Text style={styles.modalTitle}>{title}</Text>
        <ScrollView>
          {Object.entries(options).map(([k, v]) => (
            <TouchableOpacity key={k}
              style={[styles.modalOption, value === k && styles.modalOptionActive]}
              onPress={() => { onChange(k); onClose(); }}>
              <Text style={{ fontSize: 20 }}>{v.emoji || v.flag || '•'}</Text>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: C.text, fontWeight: '600', fontSize: 15 }}>{v.label}</Text>
                {v.symbol && <Text style={{ color: C.muted, fontSize: 12 }}>{k} · {v.symbol}</Text>}
              </View>
              {value === k && (
                <View style={styles.checkCircle}>
                  <Text style={{ color: '#000', fontWeight: '800', fontSize: 12 }}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity style={[S.btnSecondary, { marginTop: 8 }]} onPress={onClose}>
          <Text style={S.btnSecondaryText}>Закрыть</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

// ── Форма добавления ──────────────────────────────────────
function AddForm({ type, currency, onSave, onCancel }) {
  const isIncome = type === 'income';
  const [amount,  setAmount]  = useState('');
  const [cat,     setCat]     = useState(isIncome ? 'salary' : 'food');
  const [date,    setDate]    = useState(todayStr());
  const [comment, setComment] = useState('');
  const [showPicker, setShowPicker] = useState(false);

  const options = isIncome ? INCOME_SOURCES : CATEGORIES;
  const selected = options[cat] || {};
  const accentColor = isIncome ? C.teal : C.accent;

  const handleSave = () => {
    const num = parseFloat(amount.replace(',', '.'));
    if (!num || num <= 0) { Alert.alert('Ошибка', 'Введите корректную сумму'); return; }
    onSave({
      id: Date.now().toString(),
      amount: num,
      [isIncome ? 'source' : 'category']: cat,
      date,
      comment,
    });
  };

  return (
    <View style={[S.card, { borderColor: accentColor + '33' }]}>
      <TextInput
        style={S.input}
        placeholder={`Сумма (${CURRENCIES[currency]?.symbol || '₽'})`}
        placeholderTextColor={C.muted}
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />

      <TouchableOpacity
        style={[S.input, { marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
        onPress={() => setShowPicker(true)}>
        <Text style={{ color: C.text, fontSize: 15 }}>{selected.emoji} {selected.label}</Text>
        <Text style={{ color: C.muted }}>▾</Text>
      </TouchableOpacity>

      <PickerModal
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        options={options}
        value={cat}
        onChange={setCat}
        title={isIncome ? 'Источник дохода' : 'Категория расхода'}
      />

      <TextInput
        style={S.input}
        placeholder="Дата (ГГГГ-ММ-ДД)"
        placeholderTextColor={C.muted}
        value={date}
        onChangeText={setDate}
      />
      <TextInput
        style={S.input}
        placeholder="Комментарий (необязательно)"
        placeholderTextColor={C.muted}
        value={comment}
        onChangeText={setComment}
      />

      <TouchableOpacity style={[S.btnPrimary, { backgroundColor: accentColor }]} onPress={handleSave}>
        <Text style={S.btnPrimaryText}>Сохранить</Text>
      </TouchableOpacity>
      <TouchableOpacity style={S.btnSecondary} onPress={onCancel}>
        <Text style={S.btnSecondaryText}>Отмена</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── ЭКРАН: Главная ────────────────────────────────────────
function HomeScreen({ expenses, income, budget, currency, onAddExpense }) {
  const [showForm, setShowForm] = useState(false);

  const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
  const totalInc = income.reduce((s, i) => s + i.amount, 0);
  const balance  = totalInc - totalExp;
  const monthExp = expenses.filter(e => e.date.startsWith(monthPfx())).reduce((s, e) => s + e.amount, 0);
  const monthInc = income.filter(i => i.date.startsWith(monthPfx())).reduce((s, i) => s + i.amount, 0);
  const over     = budget > 0 && monthExp > budget;

  const recent = [...expenses.map(e => ({ ...e, _type: 'exp' })), ...income.map(i => ({ ...i, _type: 'inc' }))]
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  return (
    <ScrollView style={S.scroll} contentContainerStyle={S.content} showsVerticalScrollIndicator={false}>

      {/* Баланс */}
      <View style={[S.card, { backgroundColor: '#141414' }]}>
        <Text style={S.label}>Общий баланс</Text>
        <Text style={[S.bigNum, { color: balance >= 0 ? C.text : C.red, marginBottom: 12 }]}>
          {balance < 0 ? '−' : ''}{fmt(Math.abs(balance), currency)}
        </Text>
        <View style={[S.row, { gap: 12 }]}>
          <View style={styles.balancePill}>
            <Text style={{ color: C.teal + '88', fontSize: 10, textTransform: 'uppercase' }}>Доходы</Text>
            <Text style={{ color: C.teal, fontWeight: '700', fontSize: 14, marginTop: 2 }}>+{fmt(totalInc, currency)}</Text>
          </View>
          <View style={[styles.balancePill, { borderColor: C.accent + '33' }]}>
            <Text style={{ color: C.accent + '88', fontSize: 10, textTransform: 'uppercase' }}>Расходы</Text>
            <Text style={{ color: C.accent, fontWeight: '700', fontSize: 14, marginTop: 2 }}>−{fmt(totalExp, currency)}</Text>
          </View>
        </View>
      </View>

      {/* Бюджет */}
      {budget > 0 && (
        <View style={S.card}>
          <View style={S.spaceBetween}>
            <Text style={{ color: C.muted, fontSize: 12 }}>Бюджет месяца</Text>
            <Text style={{ color: over ? C.red : C.accent, fontWeight: '700', fontSize: 13 }}>
              {fmt(monthExp, currency)} / {fmt(budget, currency)}
            </Text>
          </View>
          <View style={{ marginTop: 10, marginBottom: over ? 8 : 0 }}>
            <ProgressBar value={monthExp} max={budget} color={over ? C.red : C.accent} />
          </View>
          {over && <Text style={{ color: C.red, fontSize: 12, marginTop: 4 }}>⚠️ Перерасход!</Text>}
        </View>
      )}

      {/* Мини-статистика */}
      <View style={[S.row, { gap: 10, marginBottom: 12 }]}>
        <View style={[S.card, { flex: 1, marginBottom: 0 }]}>
          <Text style={S.label}>За месяц</Text>
          <Text style={{ color: C.accent, fontWeight: '700', fontSize: 16 }}>−{fmt(monthExp, currency)}</Text>
        </View>
        <View style={[S.card, { flex: 1, marginBottom: 0 }]}>
          <Text style={S.label}>Получено</Text>
          <Text style={{ color: C.teal, fontWeight: '700', fontSize: 16 }}>+{fmt(monthInc, currency)}</Text>
        </View>
      </View>

      {/* Кнопка добавить расход */}
      <TouchableOpacity
        style={[S.btnPrimary, showForm && { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.accent + '44' }]}
        onPress={() => setShowForm(v => !v)}>
        <Text style={[S.btnPrimaryText, showForm && { color: C.accent }]}>
          {showForm ? '✕  Отмена' : '+ Добавить расход'}
        </Text>
      </TouchableOpacity>

      {showForm && (
        <AddForm type="expense" currency={currency}
          onSave={(e) => { onAddExpense(e); setShowForm(false); }}
          onCancel={() => setShowForm(false)} />
      )}

      {/* Последние операции */}
      <Text style={S.sectionLabel}>Последние операции</Text>
      {recent.length === 0
        ? <Text style={{ color: C.muted2, textAlign: 'center', padding: 24 }}>Нет операций</Text>
        : recent.map(item => (
            <TxCard key={item.id} item={item} isIncome={item._type === 'inc'}
              currency={currency} onDelete={() => {}} />
          ))
      }
    </ScrollView>
  );
}

// ── ЭКРАН: Кошелёк ────────────────────────────────────────
function WalletScreen({ income, expenses, currency, onAddIncome, onDeleteIncome }) {
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter]     = useState('all');

  const totalInc = income.reduce((s, i) => s + i.amount, 0);
  const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
  const balance  = totalInc - totalExp;

  const list = [...income]
    .filter(i => filter === 'all' || i.source === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const sourceBreakdown = Object.entries(INCOME_SOURCES).map(([k, v]) => ({
    ...v, key: k,
    total: income.filter(i => i.source === k).reduce((s, i) => s + i.amount, 0),
  })).filter(s => s.total > 0).sort((a, b) => b.total - a.total);

  return (
    <ScrollView style={S.scroll} contentContainerStyle={S.content} showsVerticalScrollIndicator={false}>

      {/* Баланс кошелька */}
      <View style={[S.card, { borderColor: C.teal + '33' }]}>
        <Text style={[S.label, { color: C.teal + '88' }]}>Доступный баланс</Text>
        <Text style={[S.bigNum, { color: balance >= 0 ? C.teal : C.red, marginBottom: 14 }]}>
          {balance < 0 ? '−' : ''}{fmt(Math.abs(balance), currency)}
        </Text>
        <View style={[S.row, { gap: 10 }]}>
          <View style={[styles.balancePill, { flex: 1, borderColor: C.teal + '33' }]}>
            <Text style={{ color: C.teal + '88', fontSize: 10, textTransform: 'uppercase' }}>Получено</Text>
            <Text style={{ color: C.teal, fontWeight: '700', marginTop: 2 }}>+{fmt(totalInc, currency)}</Text>
          </View>
          <View style={[styles.balancePill, { flex: 1, borderColor: C.accent + '33' }]}>
            <Text style={{ color: C.accent + '88', fontSize: 10, textTransform: 'uppercase' }}>Потрачено</Text>
            <Text style={{ color: C.accent, fontWeight: '700', marginTop: 2 }}>−{fmt(totalExp, currency)}</Text>
          </View>
        </View>
      </View>

      {/* Разбивка по источникам */}
      {sourceBreakdown.length > 0 && (
        <View style={S.card}>
          <Text style={S.label}>Источники дохода</Text>
          {sourceBreakdown.map(s => (
            <View key={s.key} style={{ marginBottom: 12 }}>
              <View style={S.spaceBetween}>
                <Text style={{ color: C.muted, fontSize: 13 }}>{s.emoji} {s.label}</Text>
                <Text style={{ color: C.text, fontWeight: '600', fontSize: 13 }}>{fmt(s.total, currency)}</Text>
              </View>
              <View style={{ marginTop: 6 }}>
                <ProgressBar value={s.total} max={totalInc} color={s.color} />
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Кнопка добавить доход */}
      <TouchableOpacity
        style={[S.btnPrimary, { backgroundColor: showForm ? 'transparent' : C.teal }, showForm && { borderWidth: 1, borderColor: C.teal + '44' }]}
        onPress={() => setShowForm(v => !v)}>
        <Text style={[S.btnPrimaryText, showForm && { color: C.teal }]}>
          {showForm ? '✕  Отмена' : '+ Добавить доход'}
        </Text>
      </TouchableOpacity>

      {showForm && (
        <AddForm type="income" currency={currency}
          onSave={(i) => { onAddIncome(i); setShowForm(false); }}
          onCancel={() => setShowForm(false)} />
      )}

      {/* Фильтр */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
        {[['all', '✦ Все'], ...Object.entries(INCOME_SOURCES).map(([k, v]) => [k, `${v.emoji} ${v.label}`])].map(([k, l]) => (
          <TouchableOpacity key={k} style={[S.chip, filter === k ? S.chipActive : S.chipInactive]} onPress={() => setFilter(k)}>
            <Text style={filter === k ? S.chipTextActive : S.chipTextInactive}>{l}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Список доходов */}
      {list.length === 0
        ? <Text style={{ color: C.muted2, textAlign: 'center', padding: 24 }}>Нет доходов</Text>
        : list.map(item => <TxCard key={item.id} item={item} isIncome currency={currency} onDelete={onDeleteIncome} />)
      }
    </ScrollView>
  );
}

// ── ЭКРАН: История расходов ───────────────────────────────
function HistoryScreen({ expenses, currency, onDelete }) {
  const [catFilter, setCatFilter] = useState('all');
  const [sort, setSort]           = useState('date-desc');
  const [search, setSearch]       = useState('');

  let list = expenses.filter(e => {
    if (catFilter !== 'all' && e.category !== catFilter) return false;
    if (search && !e.comment.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  list = [...list].sort((a, b) => {
    if (sort === 'date-desc')   return b.date.localeCompare(a.date);
    if (sort === 'date-asc')    return a.date.localeCompare(b.date);
    if (sort === 'amount-desc') return b.amount - a.amount;
    if (sort === 'amount-asc')  return a.amount - b.amount;
    return 0;
  });

  const total = list.reduce((s, e) => s + e.amount, 0);

  return (
    <View style={S.screen}>
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <TextInput
          style={[S.input, { marginBottom: 10 }]}
          placeholder="🔍 Поиск по комментарию..."
          placeholderTextColor={C.muted}
          value={search}
          onChangeText={setSearch}
        />

        {/* Фильтр по категории */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {[['all', '✦ Все'], ...Object.entries(CATEGORIES).map(([k, v]) => [k, `${v.emoji} ${v.label}`])].map(([k, l]) => (
            <TouchableOpacity key={k} style={[S.chip, catFilter === k ? S.chipActive : S.chipInactive]} onPress={() => setCatFilter(k)}>
              <Text style={catFilter === k ? S.chipTextActive : S.chipTextInactive}>{l}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Сортировка */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {[['date-desc','↓ Новые'],['date-asc','↑ Старые'],['amount-desc','↓ Дорогие'],['amount-asc','↑ Дешёвые']].map(([v, l]) => (
            <TouchableOpacity key={v} style={[S.chip, sort === v ? S.chipActive : S.chipInactive]} onPress={() => setSort(v)}>
              <Text style={sort === v ? S.chipTextActive : S.chipTextInactive}>{l}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {list.length > 0 && (
          <View style={S.spaceBetween}>
            <Text style={{ color: C.muted, fontSize: 12 }}>{list.length} операций</Text>
            <Text style={{ color: C.accent, fontWeight: '700', fontSize: 13 }}>Итого: −{fmt(total, currency)}</Text>
          </View>
        )}
      </View>

      <FlatList
        data={list}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 12, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={{ color: C.muted2, textAlign: 'center', padding: 32 }}>Ничего не найдено</Text>}
        renderItem={({ item }) => <TxCard item={item} currency={currency} onDelete={onDelete} />}
      />
    </View>
  );
}

// ── ЭКРАН: Статистика ─────────────────────────────────────
function StatsScreen({ expenses, income, currency }) {
  const [period, setPeriod] = useState('month');
  const now = new Date();

  const fexp = expenses.filter(e => {
    if (period === 'month') return e.date.startsWith(now.toISOString().slice(0, 7));
    if (period === 'year')  return e.date.startsWith(String(now.getFullYear()));
    return true;
  });
  const finc = income.filter(i => {
    if (period === 'month') return i.date.startsWith(now.toISOString().slice(0, 7));
    if (period === 'year')  return i.date.startsWith(String(now.getFullYear()));
    return true;
  });

  const totalExp = fexp.reduce((s, e) => s + e.amount, 0);
  const totalInc = finc.reduce((s, i) => s + i.amount, 0);

  const byCategory = Object.entries(CATEGORIES).map(([k, v]) => ({
    ...v, key: k,
    total: fexp.filter(e => e.category === k).reduce((s, e) => s + e.amount, 0),
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  return (
    <ScrollView style={S.scroll} contentContainerStyle={S.content} showsVerticalScrollIndicator={false}>

      {/* Период */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
        {[['month','Месяц'],['year','Год'],['all','Всё время']].map(([v, l]) => (
          <TouchableOpacity key={v} style={[S.chip, period === v ? S.chipActive : S.chipInactive]} onPress={() => setPeriod(v)}>
            <Text style={period === v ? S.chipTextActive : S.chipTextInactive}>{l}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Сводка */}
      <View style={[S.row, { gap: 10, marginBottom: 12 }]}>
        <View style={[S.card, { flex: 1, marginBottom: 0, borderColor: C.accent + '22' }]}>
          <Text style={[S.label, { color: C.accent + '88' }]}>Расходы</Text>
          <Text style={{ color: C.accent, fontSize: 20, fontWeight: '800' }}>{fmt(totalExp, currency)}</Text>
          <Text style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{fexp.length} операций</Text>
        </View>
        <View style={[S.card, { flex: 1, marginBottom: 0, borderColor: C.teal + '22' }]}>
          <Text style={[S.label, { color: C.teal + '88' }]}>Доходы</Text>
          <Text style={{ color: C.teal, fontSize: 20, fontWeight: '800' }}>{fmt(totalInc, currency)}</Text>
          <Text style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{finc.length} операций</Text>
        </View>
      </View>

      {/* По категориям */}
      {byCategory.length > 0 ? (
        <View style={S.card}>
          <Text style={S.label}>Расходы по категориям</Text>
          {byCategory.map(c => (
            <View key={c.key} style={{ marginBottom: 14 }}>
              <View style={S.spaceBetween}>
                <Text style={{ color: C.muted, fontSize: 13 }}>{c.emoji} {c.label}</Text>
                <View style={S.row}>
                  <Text style={{ color: C.muted, fontSize: 12, marginRight: 8 }}>
                    {totalExp > 0 ? Math.round(c.total / totalExp * 100) : 0}%
                  </Text>
                  <Text style={{ color: C.text, fontWeight: '600', fontSize: 13 }}>{fmt(c.total, currency)}</Text>
                </View>
              </View>
              <View style={{ marginTop: 6 }}>
                <ProgressBar value={c.total} max={totalExp} color={c.color} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Text style={{ color: C.muted2, textAlign: 'center', padding: 32 }}>Нет данных за период</Text>
      )}

      {/* Итог */}
      {(totalInc > 0 || totalExp > 0) && (
        <View style={[S.card, { borderColor: (totalInc - totalExp) >= 0 ? C.teal + '33' : C.red + '33' }]}>
          <Text style={S.label}>Результат периода</Text>
          <Text style={{
            fontSize: 28, fontWeight: '800',
            color: (totalInc - totalExp) >= 0 ? C.teal : C.red,
          }}>
            {(totalInc - totalExp) >= 0 ? '+' : '−'}{fmt(Math.abs(totalInc - totalExp), currency)}
          </Text>
          <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>
            {(totalInc - totalExp) >= 0 ? 'Вы в плюсе 🎉' : 'Расходы превысили доходы ⚠️'}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

// ── ЭКРАН: Настройки ──────────────────────────────────────
function SettingsScreen({ budget, setBudget, currency, setCurrency, expenses, income, onClear }) {
  const [budgetInput, setBudgetInput] = useState(String(budget || ''));
  const [saved, setSaved]             = useState(false);
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);

  const saveBudget = () => {
    const num = parseFloat(budgetInput.replace(',', '.'));
    setBudget(isNaN(num) ? 0 : num);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const confirmClear = () => {
    Alert.alert('Удалить все данные?', 'Это действие необратимо. Все расходы и доходы будут удалены.', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: onClear },
    ]);
  };

  const totalInc = income.reduce((s, i) => s + i.amount, 0);
  const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
  const curr = CURRENCIES[currency] || CURRENCIES.RUB;

  return (
    <ScrollView style={S.scroll} contentContainerStyle={S.content} showsVerticalScrollIndicator={false}>

      {/* Валюта */}
      <View style={S.card}>
        <Text style={[S.title, { fontSize: 17, marginBottom: 4 }]}>🌍 Валюта</Text>
        <Text style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>Выберите валюту для отображения сумм</Text>
        <TouchableOpacity
          style={[S.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 0 }]}
          onPress={() => setShowCurrencyPicker(true)}>
          <View style={S.row}>
            <Text style={{ fontSize: 24, marginRight: 10 }}>{curr.flag}</Text>
            <View>
              <Text style={{ color: C.text, fontWeight: '600', fontSize: 15 }}>{curr.label}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{currency} · {curr.symbol}</Text>
            </View>
          </View>
          <Text style={{ color: C.accent, fontSize: 14 }}>Изменить ▾</Text>
        </TouchableOpacity>
        <PickerModal
          visible={showCurrencyPicker}
          onClose={() => setShowCurrencyPicker(false)}
          options={CURRENCIES}
          value={currency}
          onChange={setCurrency}
          title="Выберите валюту"
        />
      </View>

      {/* Бюджет */}
      <View style={S.card}>
        <Text style={[S.title, { fontSize: 17, marginBottom: 4 }]}>💰 Месячный бюджет</Text>
        <Text style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>Установите лимит расходов на месяц</Text>
        <TextInput
          style={S.input}
          placeholder={`Сумма (${curr.symbol})`}
          placeholderTextColor={C.muted}
          keyboardType="numeric"
          value={budgetInput}
          onChangeText={setBudgetInput}
        />
        <TouchableOpacity
          style={[S.btnPrimary, saved && { backgroundColor: C.teal }]}
          onPress={saveBudget}>
          <Text style={S.btnPrimaryText}>{saved ? '✓ Сохранено!' : 'Сохранить бюджет'}</Text>
        </TouchableOpacity>
        {budget > 0 && (
          <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>
            Текущий лимит: <Text style={{ color: C.accent, fontWeight: '700' }}>{fmt(budget, currency)}/мес</Text>
          </Text>
        )}
      </View>

      {/* Статистика */}
      <Text style={S.sectionLabel}>Данные</Text>
      {[
        ['Записей расходов', `${expenses.length} шт`, C.text],
        ['Записей доходов',  `${income.length} шт`,   C.text],
        ['Всего потрачено',  fmt(totalExp, currency),  C.accent],
        ['Всего получено',   fmt(totalInc, currency),  C.teal],
        ['Баланс', (totalInc - totalExp >= 0 ? '+' : '−') + fmt(Math.abs(totalInc - totalExp), currency), totalInc - totalExp >= 0 ? C.green : C.red],
      ].map(([label, value, color]) => (
        <View key={label} style={[S.card, { padding: 14, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
          <Text style={{ color: C.muted, fontSize: 14 }}>{label}</Text>
          <Text style={{ color, fontWeight: '600', fontSize: 14 }}>{value}</Text>
        </View>
      ))}

      {/* Опасная зона */}
      <View style={[S.card, { borderColor: C.red + '33', marginTop: 8 }]}>
        <Text style={{ color: C.red, fontWeight: '700', fontSize: 16, marginBottom: 4 }}>⚠️ Удалить все данные</Text>
        <Text style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>Все расходы и доходы будут удалены навсегда</Text>
        <TouchableOpacity
          style={[S.btnSecondary, { borderColor: C.red + '55' }]}
          onPress={confirmClear}>
          <Text style={{ color: C.red, fontSize: 15, fontWeight: '600' }}>Очистить всё</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ── Нижняя навигация ──────────────────────────────────────
const TABS = [
  { id: 'home',     icon: '◉', label: 'Главная'  },
  { id: 'wallet',   icon: '◈', label: 'Кошелёк'  },
  { id: 'history',  icon: '≡', label: 'История'  },
  { id: 'stats',    icon: '◫', label: 'Графики'  },
  { id: 'settings', icon: '⊙', label: 'Настройки'},
];

function BottomNav({ tab, setTab }) {
  return (
    <View style={styles.navBar}>
      {TABS.map(t => {
        const active = tab === t.id;
        const color  = active ? (t.id === 'wallet' ? C.teal : C.accent) : C.muted2;
        return (
          <TouchableOpacity key={t.id} style={styles.navBtn} onPress={() => setTab(t.id)}>
            <Text style={{ fontSize: 22, color }}>{t.icon}</Text>
            <Text style={{ fontSize: 9, color, fontWeight: active ? '700' : '400', marginTop: 2 }}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── ROOT APP ──────────────────────────────────────────────
export default function App() {
  const [tab,      setTab]         = useState('home');
  const [expenses, setExpenses]    = useState([]);
  const [income,   setIncome]      = useState([]);
  const [budget,   setBudgetVal]   = useState(0);
  const [currency, setCurrencyVal] = useState('RUB');
  const [loaded,   setLoaded]      = useState(false);

  // Загрузка данных
  useEffect(() => {
    (async () => {
      try {
        const d = await AsyncStorage.getItem(SK_EXP);
        setExpenses(d ? JSON.parse(d) : DEFAULT_EXPENSES);
      } catch { setExpenses(DEFAULT_EXPENSES); }
      try {
        const d = await AsyncStorage.getItem(SK_INC);
        setIncome(d ? JSON.parse(d) : DEFAULT_INCOME);
      } catch { setIncome(DEFAULT_INCOME); }
      try {
        const d = await AsyncStorage.getItem(SK_BUDGET);
        setBudgetVal(d ? parseFloat(d) : 50000);
      } catch { setBudgetVal(50000); }
      try {
        const d = await AsyncStorage.getItem(SK_CURRENCY);
        setCurrencyVal(d || 'RUB');
      } catch { setCurrencyVal('RUB'); }
      setLoaded(true);
    })();
  }, []);

  const saveExp = useCallback(async (list) => {
    try { await AsyncStorage.setItem(SK_EXP, JSON.stringify(list)); } catch {}
  }, []);

  const saveInc = useCallback(async (list) => {
    try { await AsyncStorage.setItem(SK_INC, JSON.stringify(list)); } catch {}
  }, []);

  const setBudget = useCallback(async (val) => {
    setBudgetVal(val);
    try { await AsyncStorage.setItem(SK_BUDGET, String(val)); } catch {}
  }, []);

  const setCurrency = useCallback(async (val) => {
    setCurrencyVal(val);
    try { await AsyncStorage.setItem(SK_CURRENCY, val); } catch {}
  }, []);

  const addExpense  = useCallback((e) => setExpenses(p => { const n = [e, ...p]; saveExp(n); return n; }), [saveExp]);
  const addIncome   = useCallback((i) => setIncome  (p => { const n = [i, ...p]; saveInc(n); return n; }), [saveInc]);
  const delExpense  = useCallback((id) => setExpenses(p => { const n = p.filter(e => e.id !== id); saveExp(n); return n; }), [saveExp]);
  const delIncome   = useCallback((id) => setIncome  (p => { const n = p.filter(i => i.id !== id); saveInc(n); return n; }), [saveInc]);
  const clearAll    = useCallback(() => { setExpenses([]); setIncome([]); saveExp([]); saveInc([]); }, [saveExp, saveInc]);

  const totalInc = income.reduce((s, i) => s + i.amount, 0);
  const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
  const balance  = totalInc - totalExp;
  const curr     = CURRENCIES[currency] || CURRENCIES.RUB;
  const HEADER_TITLES = { home: null, wallet: 'Кошелёк', history: 'История', stats: 'Статистика', settings: 'Настройки' };

  if (!loaded) {
    return (
      <View style={[S.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle="light-content" backgroundColor={C.bg} />
        <Text style={{ color: C.accent, fontSize: 36, fontWeight: '800' }}>
          Spend<Text style={{ color: C.text }}>ly</Text>
        </Text>
        <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} />
      </View>
    );
  }

  return (
    <View style={S.screen}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* Заголовок */}
      <View style={styles.header}>
        {tab === 'home' ? (
          <Text style={{ fontSize: 32, fontWeight: '800', color: C.text, letterSpacing: -1 }}>
            <Text style={{ color: C.accent }}>Spend</Text>ly
          </Text>
        ) : (
          <Text style={{ fontSize: 24, fontWeight: '800', color: C.text, letterSpacing: -0.5 }}>
            {HEADER_TITLES[tab]}
          </Text>
        )}
        <View style={S.row}>
          {/* Валюта */}
          <TouchableOpacity
            style={styles.currBadge}
            onPress={() => setTab('settings')}>
            <Text style={{ fontSize: 16 }}>{curr.flag}</Text>
            <Text style={{ color: C.accent, fontWeight: '700', fontSize: 13, marginLeft: 4 }}>{currency}</Text>
          </TouchableOpacity>
          {/* Баланс */}
          {tab === 'home' && (
            <View style={[styles.balanceBadge, { borderColor: balance >= 0 ? C.teal + '44' : C.red + '44', backgroundColor: balance >= 0 ? C.teal + '15' : C.red + '15' }]}>
              <Text style={{ color: balance >= 0 ? C.teal : C.red, fontWeight: '700', fontSize: 12 }}>
                {balance >= 0 ? '+' : '−'}{fmt(Math.abs(balance), currency)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Контент */}
      {tab === 'home'     && <HomeScreen    expenses={expenses} income={income}   budget={budget}   currency={currency} onAddExpense={addExpense} />}
      {tab === 'wallet'   && <WalletScreen  income={income}     expenses={expenses} currency={currency} onAddIncome={addIncome} onDeleteIncome={delIncome} />}
      {tab === 'history'  && <HistoryScreen expenses={expenses} currency={currency} onDelete={delExpense} />}
      {tab === 'stats'    && <StatsScreen   expenses={expenses} income={income}   currency={currency} />}
      {tab === 'settings' && <SettingsScreen budget={budget} setBudget={setBudget} currency={currency} setCurrency={setCurrency} expenses={expenses} income={income} onClear={clearAll} />}

      <BottomNav tab={tab} setTab={setTab} />
    </View>
  );
}

// ── Дополнительные стили ──────────────────────────────────
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 14 : 10,
    paddingBottom: 12,
    backgroundColor: C.bg,
  },
  currBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.input,
    borderWidth: 1,
    borderColor: C.border2,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 8,
  },
  balanceBadge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  navBar: {
    flexDirection: 'row',
    backgroundColor: C.bg,
    borderTopWidth: 1,
    borderTopColor: '#181818',
    paddingBottom: Platform.OS === 'ios' ? 20 : 4,
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  txIcon: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  tag: {
    paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 20, borderWidth: 1,
  },
  balancePill: {
    flex: 1, backgroundColor: C.teal + '11',
    borderWidth: 1, borderColor: C.teal + '22',
    borderRadius: 12, padding: 10,
  },
  modalOverlay: {
    flex: 1, backgroundColor: '#00000088',
  },
  modalSheet: {
    backgroundColor: '#181818',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, maxHeight: '70%',
  },
  modalTitle: {
    color: C.text, fontSize: 18, fontWeight: '700',
    marginBottom: 16, textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14, borderRadius: 14, marginBottom: 6,
    backgroundColor: C.input,
  },
  modalOptionActive: {
    backgroundColor: C.accent + '15',
    borderWidth: 1, borderColor: C.accent + '44',
  },
  checkCircle: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: C.accent,
    alignItems: 'center', justifyContent: 'center',
  },
});
