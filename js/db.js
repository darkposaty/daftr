// js/db.js – Daftr IndexedDB

const DB_NAME = 'DaftrDB';
const DB_VER  = 1;
let _db = null;

export async function openDB() {
  if (_db) return _db;
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onerror = () => rej(req.error);
    req.onsuccess = () => { _db = req.result; res(_db); };
    req.onupgradeneeded = e => {
      const d = e.target.result;

      if (!d.objectStoreNames.contains('products')) {
        const s = d.createObjectStore('products', { keyPath:'id', autoIncrement:true });
        s.createIndex('name','name'); s.createIndex('sku','sku');
      }
      if (!d.objectStoreNames.contains('customers')) {
        const s = d.createObjectStore('customers', { keyPath:'id', autoIncrement:true });
        s.createIndex('name','name'); s.createIndex('phone','phone');
      }
      if (!d.objectStoreNames.contains('invoices')) {
        const s = d.createObjectStore('invoices', { keyPath:'id', autoIncrement:true });
        s.createIndex('date','date'); s.createIndex('customer_id','customer_id'); s.createIndex('type','type');
      }
      if (!d.objectStoreNames.contains('invoice_items')) {
        const s = d.createObjectStore('invoice_items', { keyPath:'id', autoIncrement:true });
        s.createIndex('invoice_id','invoice_id'); s.createIndex('product_id','product_id');
      }
      if (!d.objectStoreNames.contains('debts')) {
        const s = d.createObjectStore('debts', { keyPath:'id', autoIncrement:true });
        s.createIndex('customer_id','customer_id'); s.createIndex('invoice_id','invoice_id');
      }
      if (!d.objectStoreNames.contains('payments')) {
        const s = d.createObjectStore('payments', { keyPath:'id', autoIncrement:true });
        s.createIndex('debt_id','debt_id'); s.createIndex('date','date');
      }
      // NEW: creditor_debts – debts WE OWE to someone
      if (!d.objectStoreNames.contains('creditor_debts')) {
        const s = d.createObjectStore('creditor_debts', { keyPath:'id', autoIncrement:true });
        s.createIndex('creditor_id','creditor_id');
      }
      if (!d.objectStoreNames.contains('creditors')) {
        d.createObjectStore('creditors', { keyPath:'id', autoIncrement:true });
      }
    };
  });
}

export async function getAll(store) {
  const d = await openDB();
  return new Promise((res,rej) => {
    const r = d.transaction(store,'readonly').objectStore(store).getAll();
    r.onsuccess = () => res(r.result);
    r.onerror   = () => rej(r.error);
  });
}

export async function getById(store, id) {
  const d = await openDB();
  return new Promise((res,rej) => {
    const r = d.transaction(store,'readonly').objectStore(store).get(id);
    r.onsuccess = () => res(r.result);
    r.onerror   = () => rej(r.error);
  });
}

export async function getByIndex(store, idx, val) {
  const d = await openDB();
  return new Promise((res,rej) => {
    const r = d.transaction(store,'readonly').objectStore(store).index(idx).getAll(val);
    r.onsuccess = () => res(r.result);
    r.onerror   = () => rej(r.error);
  });
}

export async function add(store, data) {
  const d = await openDB();
  return new Promise((res,rej) => {
    const r = d.transaction(store,'readwrite').objectStore(store).add(data);
    r.onsuccess = () => res(r.result);
    r.onerror   = () => rej(r.error);
  });
}

export async function put(store, data) {
  const d = await openDB();
  return new Promise((res,rej) => {
    const r = d.transaction(store,'readwrite').objectStore(store).put(data);
    r.onsuccess = () => res(r.result);
    r.onerror   = () => rej(r.error);
  });
}

export async function remove(store, id) {
  const d = await openDB();
  return new Promise((res,rej) => {
    const r = d.transaction(store,'readwrite').objectStore(store).delete(id);
    r.onsuccess = () => res(true);
    r.onerror   = () => rej(r.error);
  });
}

export async function clearStore(store) {
  const d = await openDB();
  return new Promise((res,rej) => {
    const r = d.transaction(store,'readwrite').objectStore(store).clear();
    r.onsuccess = () => res(true);
    r.onerror   = () => rej(r.error);
  });
}

export async function getCount(store) {
  const d = await openDB();
  return new Promise((res,rej) => {
    const r = d.transaction(store,'readonly').objectStore(store).count();
    r.onsuccess = () => res(r.result);
    r.onerror   = () => rej(r.error);
  });
}

const ALL_STORES = ['products','customers','invoices','invoice_items','debts','payments','creditors','creditor_debts'];

export async function exportAll() {
  const out = {};
  for (const s of ALL_STORES) out[s] = await getAll(s);
  return out;
}

export async function importAll(data) {
  for (const s of ALL_STORES) {
    await clearStore(s);
    if (data[s]) for (const item of data[s]) await put(s, item);
  }
}
