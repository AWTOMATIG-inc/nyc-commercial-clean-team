"use client";

// DEMO ONLY. Employees live in this browser's localStorage, never in the
// database. "Reset demo data" puts the seed list back.
import { useCallback, useSyncExternalStore } from "react";
import { SEED_EMPLOYEES } from "@/constant/tracking/demoData";

const STORAGE_KEY = "nyc-demo-employees-v1";
const listeners = new Set();
let cache = null;

function read() {
  if (cache === null) {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      cache = Array.isArray(saved) ? saved : SEED_EMPLOYEES;
    } catch {
      cache = SEED_EMPLOYEES;
    }
  }
  return cache;
}

function write(next) {
  cache = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const serverList = () => SEED_EMPLOYEES;
const isClient = () => true;
const isServer = () => false;

export function useDemoEmployees() {
  const employees = useSyncExternalStore(subscribe, read, serverList);
  const loaded = useSyncExternalStore(subscribe, isClient, isServer);

  const addEmployee = useCallback((data) => {
    const list = read();
    const maxId = list.reduce((max, x) => Math.max(max, Number(String(x.id).replace(/\D/g, "")) || 0), 1000);
    write([{ ...data, id: `EMP-${maxId + 1}` }, ...list]);
  }, []);

  const updateEmployee = useCallback((id, data) => {
    write(read().map((x) => (x.id === id ? { ...x, ...data } : x)));
  }, []);

  const removeEmployee = useCallback((id) => {
    write(read().filter((x) => x.id !== id));
  }, []);

  const resetEmployees = useCallback(() => write(SEED_EMPLOYEES), []);

  return { employees, loaded, addEmployee, updateEmployee, removeEmployee, resetEmployees };
}
