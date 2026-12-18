// หน้าจอ: DOM และ event (CP5–CP6)
// main.ts ไม่มีกฎของระบบเอง ทุกปุ่มเรียกฟังก์ชันใน borrowRules.ts
// ลำดับทุกครั้ง: event → กฎ → saveItems → render
import type { Equipment } from "../types";
import { loadItems, saveItems } from "../data/store";
// CP5–CP6: import ฟังก์ชันที่ต้องใช้เพิ่ม
import { addItem, borrowItem, listAvailable, removeItem, returnItem } from "../domain/borrowRules";

// ผู้ยืมของแอปนี้
const USER_ID = "ก้อง";

// ---------- หา element ----------
// querySelector อาจได้ null และได้ type กว้าง ๆ เป็น Element
// จึงเช็คด้วย instanceof ก่อนใช้ (ห้ามใช้ ! หรือ as)
const list = document.querySelector("#equipment-list");
const summary = document.querySelector("#summary");
const message = document.querySelector("#message");
// CP6: หา #add-form (HTMLFormElement) และ #new-name (HTMLInputElement) แบบเดียวกัน
const form = document.querySelector("#add-form");
const input = document.querySelector("#new-name");
if (!(list instanceof HTMLUListElement)) throw new Error("ไม่พบ <ul id=\"equipment-list\">");
if (!(summary instanceof HTMLParagraphElement)) throw new Error("ไม่พบ <p id=\"summary\">");
if (!(message instanceof HTMLParagraphElement)) throw new Error("ไม่พบ <p id=\"message\">");
if (!(form instanceof HTMLFormElement)) throw new Error("ไม่พบ <form id=\"add-form\">");
if (!(input instanceof HTMLInputElement)) throw new Error("ไม่พบ <input id=\"new-name\">");

// ---------- state ----------
// ข้อมูลอยู่ที่ตัวแปรนี้ที่เดียว หน้าจอวาดจากตัวแปรนี้
let items: Equipment[] = loadItems();

// ฟังก์ชันที่ใช้ element ข้างบน เขียนเป็น arrow function (const ... = () => {})
// ถ้าเขียน function render() {...} TS จะฟ้อง 'list' is possibly 'null' ทั้งที่เช็คแล้ว
// เพราะ function ถูกยกขึ้นไปไว้บนสุดของไฟล์ ก่อนบรรทัดที่เช็ค

// ---------- แสดงข้อความ ----------
// ส่งข้อความว่าง "" เพื่อซ่อน
const showMessage = (text: string, kind: "error" | "info" = "error"): void => {
  message.textContent = text;
  message.dataset.kind = kind;
  message.hidden = text === "";
};

// ---------- CP5 render ----------
// สร้างปุ่มหนึ่งปุ่ม: action บอกว่าทำอะไร (borrow/return/remove), id บอกว่ากับชิ้นไหน
const makeButton = (action: string, label: string, id: number): HTMLButtonElement => {
  const button = document.createElement("button");
  button.type = "button"; // กันไม่ให้ปุ่มทำหน้าที่ submit ฟอร์ม
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = String(id); // dataset เก็บได้เฉพาะ string
  return button;
};

const render = (current: readonly Equipment[]): void => {
  // 4. summary บอกจำนวนที่ว่างด้วย เช่น "มีอุปกรณ์ 4 รายการ · ว่าง 2" (ใช้ listAvailable)
  summary.textContent = `มีอุปกรณ์ ${current.length} รายการ · ว่าง ${listAvailable(current).length}`;

  // 1. list.replaceChildren() ล้างของเก่าก่อน
  list.replaceChildren();

  // 2. ทุกชิ้นสร้าง <li> (ต่อยอดจาก Lab 1 CP5 ที่ใช้ for...of + createElement("li"))
  for (const item of current) {
    const li = document.createElement("li");

    // <span> ข้อความ "กล้อง · ว่าง" หรือ "โปรเจกเตอร์ · อาจารย์ยืม"
    // 3. ใช้ textContent เท่านั้น ห้ามใช้ innerHTML กับชื่ออุปกรณ์ (XSS)
    const span = document.createElement("span");
    const state = item.status === "available" ? "ว่าง" : `${item.borrowedBy ?? ""}ยืม`;
    span.textContent = `${item.name} · ${state}`;
    li.append(span);

    // ปุ่ม "ยืม" ถ้าว่าง หรือ "คืน" ถ้าถูกยืม
    if (item.status === "available") {
      li.append(makeButton("borrow", "ยืม", item.id));
    } else {
      li.append(makeButton("return", "คืน", item.id));
    }
    // ปุ่ม "ลบ" มีทุกชิ้น
    li.append(makeButton("remove", "ลบ", item.id));

    list.append(li);
  }
};

// ---------- CP6 event ----------
// ฟอร์มเพิ่ม:
//   event.preventDefault() ก่อน ไม่อย่างนั้นหน้ารีโหลดและ state หาย
//   items = addItem(items, input.value) → saveItems(items) → render(items) → ล้างช่องกรอก
form.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    items = addItem(items, input.value); // กฎอยู่ใน borrowRules.ts (trim, id ใหม่)
    saveItems(items);
    render(items);
    input.value = ""; // ล้างช่องกรอกเฉพาะตอนสำเร็จ
    showMessage(""); // ซ่อนข้อความเก่า
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
  }
});

// ปุ่มในรายการ: ผูก click ที่ list ครั้งเดียว (event delegation)
// ปุ่มที่ render ใหม่จึงยังกดได้ โดยไม่ต้องผูก event ใหม่
list.addEventListener("click", (event) => {
  const button = event.target;
  // ถ้าไม่ใช่ HTMLButtonElement ให้ return
  if (!(button instanceof HTMLButtonElement)) return;
  const id = Number(button.dataset.id);

  // ทุก event ห่อด้วย try/catch แล้วแสดงข้อความ error บนหน้าจอ
  try {
    // เลือกฟังก์ชันตาม button.dataset.action: borrowItem / returnItem / removeItem
    switch (button.dataset.action) {
      case "borrow":
        items = borrowItem(items, id, USER_ID);
        break;
      case "return":
        items = returnItem(items, id);
        break;
      case "remove":
        items = removeItem(items, id);
        break;
      default:
        return; // ไม่รู้จัก action ไม่ทำอะไร
    }
    saveItems(items);
    render(items);
    showMessage(""); // ทำสำเร็จให้ซ่อนข้อความเก่า
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
  }
});

// เริ่มต้น: วาดครั้งแรก แล้วบอกว่ายืมในชื่อใคร
render(items);
showMessage(`ยืมในชื่อ ${USER_ID}`, "info");